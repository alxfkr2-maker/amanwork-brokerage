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

export async function GET() {
  try {
    const session = await getCurrentUser();

    const jobs = await prisma.jobListing.findMany({
      where: {
        isOpen: true,
        OR: [
          { moderationStatus: "APPROVED" },
          ...(session ? [{ employerId: session.userId }] : []),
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
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Please login first." }, { status: 401 });
    }

    const body = await req.json();
    const {
      title,
      description,
      category,
      location,
      workersNeeded,
      wageAmount,
      wageUnit,
    } = body;

    if (
      !title ||
      !description ||
      !VALID_CATEGORIES.includes(category) ||
      !location ||
      !wageAmount
    ) {
      return NextResponse.json(
        { error: "Please fill in all required job fields." },
        { status: 400 }
      );
    }

    const job = await prisma.jobListing.create({
      data: {
        employerId: session.userId,
        title: String(title).trim(),
        description: String(description).trim(),
        category,
        location: String(location).trim(),
        workersNeeded: Math.max(1, Number(workersNeeded) || 1),
        wageAmount: Number(wageAmount),
        wageUnit: wageUnit === "MONTHLY" ? "MONTHLY" : "DAILY",
        moderationStatus: "PENDING", // የውሸት ማስታወቂያ ለመከላከል መጀመሪያ በAdmin ይታያል
      },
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