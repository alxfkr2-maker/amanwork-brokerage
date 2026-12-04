import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { contractId, rating, comment } = await req.json();
    const numericRating = Number(rating);

    if (
      !contractId ||
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return NextResponse.json(
        { error: "Integer rating between 1 and 5 is required." },
        { status: 400 }
      );
    }

    const contract = await prisma.contract.findUnique({
      where: { id: String(contractId) },
    });

    if (!contract || contract.status !== "COMPLETED") {
      return NextResponse.json(
        { error: "You can only review completed contracts." },
        { status: 400 }
      );
    }

    let revieweeId = "";
    if (user.id === contract.employerId) {
      revieweeId = contract.workerId;
    } else if (user.id === contract.workerId) {
      revieweeId = contract.employerId;
    } else {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const existing = await prisma.review.findFirst({
      where: { contractId: contract.id, reviewerId: user.id },
    });

    if (existing) {
      return NextResponse.json(
        { error: "You have already rated this contract." },
        { status: 409 }
      );
    }

    const review = await prisma.review.create({
      data: {
        contractId: contract.id,
        reviewerId: user.id,
        revieweeId,
        rating: numericRating,
        comment: comment ? String(comment).trim() : null,
      },
    });

    await Promise.all([
      createNotification({
        userId: revieweeId,
        title: `New ${numericRating}-Star Verified Review`,
        message: `${user.fullName} left a verified contract rating on AmanWork.`,
        type: "INFO",
        link: "/jobs?tab=contracts",
      }),
      recordAuditLog({
        actorId: user.id,
        action: "REVIEW_SUBMITTED",
        targetType: "Review",
        targetId: review.id,
        metadata: { contractId: contract.id, rating: numericRating },
        ipAddress: getClientIp(req),
      }),
    ]);

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error("POST review error:", error);
    return NextResponse.json(
      { error: "Failed to submit review." },
      { status: 500 }
    );
  }
}
