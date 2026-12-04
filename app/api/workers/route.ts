import { NextResponse } from "next/server";
import { WorkerCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { normalizeCurrency } from "@/lib/currency";
import { maskPhone } from "@/lib/phone";
import { recordAuditLog } from "@/lib/audit";

const VALID_CATEGORIES: WorkerCategory[] = [
  "DOMESTIC",
  "DAILY_LABOR",
  "FARM_LABOR",
  "SKILLED",
];

export async function GET(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search")?.trim();
    const country = searchParams.get("country")?.trim().toUpperCase();
    const verifiedOnly = searchParams.get("verifiedOnly") === "true";

    const workers = await prisma.workerProfile.findMany({
      where: {
        isAvailable: true,
        user: {
          deletedAt: null,
          ...(verifiedOnly ? { isVerified: true } : {}),
        },
        ...(category && VALID_CATEGORIES.includes(category as WorkerCategory)
          ? { category: category as WorkerCategory }
          : {}),
        ...(country ? { country } : {}),
        ...(search
          ? {
              OR: [
                { skills: { contains: search, mode: "insensitive" } },
                { location: { contains: search, mode: "insensitive" } },
                {
                  user: {
                    fullName: { contains: search, mode: "insensitive" },
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            city: true,
            country: true,
            isVerified: true,
            receivedReviews: {
              select: { rating: true },
            },
          },
        },
      },
      orderBy: { user: { isVerified: "desc" } },
    });

    const formatted = workers.map((w) => {
      const reviews = w.user.receivedReviews;
      const avgRating =
        reviews.length > 0
          ? Number(
              (
                reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
              ).toFixed(1)
            )
          : null;

      return {
        id: w.id,
        userId: w.user.id,
        fullName: w.user.fullName,
        // Mask phone in directory; full phone is shared only after funded contract
        phone:
          w.user.id === user.id || user.role === "ADMIN"
            ? w.user.phone
            : maskPhone(w.user.phone),
        isVerified: w.user.isVerified,
        category: w.category,
        skills: w.skills,
        experienceYears: w.experienceYears,
        expectedWage: w.expectedWage,
        wageUnit: w.wageUnit,
        currency: w.currency,
        country: w.country || w.user.country,
        location: w.location,
        bio: w.bio,
        avgRating,
        reviewCount: reviews.length,
      };
    });

    return NextResponse.json({ workers: formatted });
  } catch (error) {
    console.error("GET workers error:", error);
    return NextResponse.json(
      { error: "Failed to load workers." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Please login first." }, { status: 401 });
    }

    if (!["WORKER", "BROKER", "ADMIN"].includes(user.role)) {
      return NextResponse.json(
        { error: "Only Worker or Broker accounts can publish worker profiles." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      category,
      skills,
      experienceYears,
      expectedWage,
      wageUnit,
      currency,
      country,
      location,
      bio,
    } = body;

    if (
      !VALID_CATEGORIES.includes(category) ||
      !skills ||
      !expectedWage ||
      Number(expectedWage) <= 0 ||
      !location
    ) {
      return NextResponse.json(
        {
          error:
            "Category, skills, positive expected wage, and location are required.",
        },
        { status: 400 }
      );
    }

    const cleanCurrency = normalizeCurrency(currency || user.preferredCurrency);
    const cleanCountry = String(country || user.country || "ET")
      .trim()
      .toUpperCase()
      .slice(0, 10);

    const profile = await prisma.workerProfile.upsert({
      where: { userId: user.id },
      update: {
        category,
        skills: String(skills).trim(),
        experienceYears: Math.max(0, Number(experienceYears) || 0),
        expectedWage: Number(expectedWage),
        wageUnit: wageUnit === "DAILY" ? "DAILY" : "MONTHLY",
        currency: cleanCurrency,
        country: cleanCountry,
        location: String(location).trim(),
        bio: bio ? String(bio).trim() : null,
        isAvailable: true,
      },
      create: {
        userId: user.id,
        category,
        skills: String(skills).trim(),
        experienceYears: Math.max(0, Number(experienceYears) || 0),
        expectedWage: Number(expectedWage),
        wageUnit: wageUnit === "DAILY" ? "DAILY" : "MONTHLY",
        currency: cleanCurrency,
        country: cleanCountry,
        location: String(location).trim(),
        bio: bio ? String(bio).trim() : null,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "WORKER_PROFILE_SAVED",
      targetType: "WorkerProfile",
      targetId: profile.id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ profile }, { status: 201 });
  } catch (error) {
    console.error("POST worker profile error:", error);
    return NextResponse.json(
      { error: "Failed to save worker profile." },
      { status: 500 }
    );
  }
}
