import { NextResponse } from "next/server";
import { WorkerCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { normalizeCurrency } from "@/lib/currency";
import { recordAuditLog } from "@/lib/audit";

const VALID_CATEGORIES: WorkerCategory[] = [
  "DOMESTIC",
  "DAILY_LABOR",
  "FARM_LABOR",
  "SKILLED",
];

const EMPLOYER_ROLES = [
  "HOUSEHOLD",
  "INVESTOR_FARMER",
  "COMPANY",
  "BROKER",
  "ADMIN",
];

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const jobs = await prisma.jobListing.findMany({
      where: {
        isOpen: true,
        OR: [
          { moderationStatus: "APPROVED" },
          { employerId: user.id },
          ...(user.organizationId
            ? [{ organizationId: user.organizationId }]
            : []),
        ],
      },
      include: {
        employer: {
          select: {
            id: true,
            fullName: true,
            role: true,
            isVerified: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
            verificationStatus: true,
          },
        },
        applications: {
          where: { workerId: user.id },
          select: { id: true, status: true },
        },
        _count: {
          select: { applications: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ jobs });
  } catch (error) {
    console.error("GET jobs error:", error);
    return NextResponse.json(
      { error: "Failed to load job listings." },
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

    if (!EMPLOYER_ROLES.includes(user.role)) {
      return NextResponse.json(
        { error: "Only employer, company, or broker accounts can post jobs." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      title,
      description,
      category,
      country,
      location,
      workersNeeded,
      wageAmount,
      wageUnit,
      currency,
    } = body;

    if (
      !title ||
      !description ||
      !VALID_CATEGORIES.includes(category) ||
      !location ||
      !wageAmount ||
      Number(wageAmount) <= 0
    ) {
      return NextResponse.json(
        { error: "Please fill in all required job fields with valid wage." },
        { status: 400 }
      );
    }

    const job = await prisma.jobListing.create({
      data: {
        employerId: user.id,
        organizationId: user.organizationId || null,
        title: String(title).trim(),
        description: String(description).trim(),
        category,
        country: String(country || user.country || "ET")
          .trim()
          .toUpperCase()
          .slice(0, 10),
        location: String(location).trim(),
        workersNeeded: Math.max(1, Math.min(500, Number(workersNeeded) || 1)),
        wageAmount: Number(wageAmount),
        wageUnit: wageUnit === "MONTHLY" ? "MONTHLY" : "DAILY",
        currency: normalizeCurrency(currency || user.preferredCurrency),
        moderationStatus: "PENDING",
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "JOB_POSTED",
      targetType: "JobListing",
      targetId: job.id,
      metadata: {
        workersNeeded: job.workersNeeded,
        currency: job.currency,
        organizationId: job.organizationId,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ job }, { status: 201 });
  } catch (error) {
    console.error("POST job error:", error);
    return NextResponse.json(
      { error: "Failed to post job." },
      { status: 500 }
    );
  }
}
