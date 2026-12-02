import { NextResponse } from "next/server";
import { WorkerCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const VALID_CATEGORIES: WorkerCategory[] = [
  "DOMESTIC",
  "DAILY_LABOR",
  "FARM_LABOR",
  "SKILLED",
];

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search")?.trim();
    const verifiedOnly = searchParams.get("verifiedOnly") === "true";

    const workers = await prisma.workerProfile.findMany({
      where: {
        isAvailable: true,
        ...(category && VALID_CATEGORIES.includes(category as WorkerCategory)
          ? { category: category as WorkerCategory }
          : {}),
        ...(verifiedOnly ? { user: { isVerified: true } } : {}),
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
        phone: w.user.phone,
        isVerified: w.user.isVerified,
        category: w.category,
        skills: w.skills,
        experienceYears: w.experienceYears,
        expectedWage: w.expectedWage,
        wageUnit: w.wageUnit,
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
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Please login first." }, { status: 401 });
    }

    const body = await req.json();
    const {
      category,
      skills,
      experienceYears,
      expectedWage,
      wageUnit,
      location,
      bio,
    } = body;

    if (
      !VALID_CATEGORIES.includes(category) ||
      !skills ||
      !expectedWage ||
      !location
    ) {
      return NextResponse.json(
        { error: "Category, skills, expected wage, and location are required." },
        { status: 400 }
      );
    }

    const profile = await prisma.workerProfile.upsert({
      where: { userId: session.userId },
      update: {
        category,
        skills: String(skills).trim(),
        experienceYears: Number(experienceYears) || 0,
        expectedWage: Number(expectedWage),
        wageUnit: wageUnit === "DAILY" ? "DAILY" : "MONTHLY",
        location: String(location).trim(),
        bio: bio ? String(bio).trim() : null,
        isAvailable: true,
      },
      create: {
        userId: session.userId,
        category,
        skills: String(skills).trim(),
        experienceYears: Number(experienceYears) || 0,
        expectedWage: Number(expectedWage),
        wageUnit: wageUnit === "DAILY" ? "DAILY" : "MONTHLY",
        location: String(location).trim(),
        bio: bio ? String(bio).trim() : null,
      },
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