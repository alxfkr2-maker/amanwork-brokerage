import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { contractId, rating, comment } = await req.json();
    const numericRating = Number(rating);

    if (!contractId || numericRating < 1 || numericRating > 5) {
      return NextResponse.json(
        { error: "Rating between 1 and 5 is required." },
        { status: 400 }
      );
    }

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (!contract || contract.status !== "COMPLETED") {
      return NextResponse.json(
        { error: "You can only review completed contracts." },
        { status: 400 }
      );
    }

    let revieweeId = "";
    if (session.userId === contract.employerId) {
      revieweeId = contract.workerId;
    } else if (session.userId === contract.workerId) {
      revieweeId = contract.employerId;
    } else {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const existing = await prisma.review.findFirst({
      where: { contractId, reviewerId: session.userId },
    });

    if (existing) {
      return NextResponse.json(
        { error: "You have already rated this contract." },
        { status: 409 }
      );
    }

    const review = await prisma.review.create({
      data: {
        contractId,
        reviewerId: session.userId,
        revieweeId,
        rating: numericRating,
        comment: comment ? String(comment).trim() : null,
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error("POST review error:", error);
    return NextResponse.json(
      { error: "Failed to submit review." },
      { status: 500 }
    );
  }
}