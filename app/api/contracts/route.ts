import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contracts = await prisma.contract.findMany({
    where: {
      OR: [{ employerId: session.userId }, { workerId: session.userId }],
    },
    include: {
      employer: { select: { id: true, fullName: true, phone: true } },
      worker: { select: { id: true, fullName: true, phone: true } },
      job: { select: { title: true, workersNeeded: true } },
      escrow: true,
      reviews: { select: { reviewerId: true, rating: true, comment: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ contracts, currentUserId: session.userId });
}

export async function POST(req: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Please login first." }, { status: 401 });
    }

    const body = await req.json();
    const { workerId, jobId, agreedWage } = body;

    let employerId = session.userId;
    let finalWorkerId = workerId as string | undefined;
    let finalWage = Number(agreedWage);

    if (jobId) {
      const job = await prisma.jobListing.findUnique({
        where: { id: jobId },
      });
      if (!job || job.moderationStatus !== "APPROVED") {
        return NextResponse.json(
          { error: "Job is not available or not yet approved." },
          { status: 400 }
        );
      }
      employerId = job.employerId;
      finalWorkerId = session.userId;
      finalWage = job.wageAmount * job.workersNeeded;
    }

    if (!finalWorkerId || !finalWage || finalWage <= 0) {
      return NextResponse.json(
        { error: "Worker and valid wage amount are required." },
        { status: 400 }
      );
    }

    if (employerId === finalWorkerId) {
      return NextResponse.json(
        { error: "You cannot create a contract with yourself." },
        { status: 400 }
      );
    }

    const commissionRate = 0.1;
    const commissionAmount = Math.round(finalWage * commissionRate);
    const totalEscrowAmount = finalWage + commissionAmount;

    const contract = await prisma.contract.create({
      data: {
        employerId,
        workerId: finalWorkerId,
        jobId: jobId || null,
        agreedWage: finalWage,
        commissionRate,
        commissionAmount,
        totalEscrowAmount,
        status: "PENDING_PAYMENT",
      },
    });

    return NextResponse.json({ contract }, { status: 201 });
  } catch (error) {
    console.error("POST contract error:", error);
    return NextResponse.json(
      { error: "Failed to create contract." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { contractId, action, method, paymentRef } = await req.json();
    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
      include: { escrow: true },
    });

    if (!contract) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    if (action === "SUBMIT_MANUAL_PAYMENT") {
      if (contract.employerId !== session.userId) {
        return NextResponse.json(
          { error: "Only the employer can submit payment proof." },
          { status: 403 }
        );
      }
      if (contract.status !== "PENDING_PAYMENT") {
        return NextResponse.json(
          { error: "Contract is not awaiting payment." },
          { status: 400 }
        );
      }
      const cleanRef = String(paymentRef || "").trim();
      const cleanMethod = String(method || "TELEBIRR").trim();
      if (cleanRef.length < 4) {
        return NextResponse.json(
          { error: "Please enter a valid Transaction Reference number." },
          { status: 400 }
        );
      }

      const [updated] = await prisma.$transaction([
        prisma.contract.update({
          where: { id: contractId },
          data: { status: "PAYMENT_REVIEW" },
        }),
        prisma.escrowTransaction.upsert({
          where: { contractId },
          update: {
            amountHeld: contract.totalEscrowAmount,
            commissionFee: contract.commissionAmount,
            paymentRef: `${cleanMethod}: ${cleanRef}`,
            status: "PENDING_CONFIRM",
          },
          create: {
            contractId,
            amountHeld: contract.totalEscrowAmount,
            commissionFee: contract.commissionAmount,
            paymentRef: `${cleanMethod}: ${cleanRef}`,
            status: "PENDING_CONFIRM",
          },
        }),
      ]);

      return NextResponse.json({ contract: updated });
    }

    if (action === "PAY_ESCROW") {
      if (contract.employerId !== session.userId) {
        return NextResponse.json(
          { error: "Only the employer can pay into Escrow." },
          { status: 403 }
        );
      }
      if (contract.status !== "PENDING_PAYMENT") {
        return NextResponse.json(
          { error: "Contract is not awaiting payment." },
          { status: 400 }
        );
      }

      const [updated] = await prisma.$transaction([
        prisma.contract.update({
          where: { id: contractId },
          data: { status: "ESCROW_HELD" },
        }),
        prisma.escrowTransaction.upsert({
          where: { contractId },
          update: {
            amountHeld: contract.totalEscrowAmount,
            commissionFee: contract.commissionAmount,
            paymentRef: `CHAPA-SIM-${Date.now()}`,
            status: "HELD",
          },
          create: {
            contractId,
            amountHeld: contract.totalEscrowAmount,
            commissionFee: contract.commissionAmount,
            paymentRef: `CHAPA-SIM-${Date.now()}`,
            status: "HELD",
          },
        }),
      ]);

      return NextResponse.json({ contract: updated });
    }

    if (action === "RELEASE_ESCROW") {
      if (contract.employerId !== session.userId) {
        return NextResponse.json(
          { error: "Only the employer can confirm & release Escrow funds." },
          { status: 403 }
        );
      }
      if (contract.status !== "ESCROW_HELD") {
        return NextResponse.json(
          { error: "No held Escrow funds to release." },
          { status: 400 }
        );
      }

      const [updated] = await prisma.$transaction([
        prisma.contract.update({
          where: { id: contractId },
          data: { status: "COMPLETED" },
        }),
        prisma.escrowTransaction.update({
          where: { contractId },
          data: { status: "RELEASED" },
        }),
      ]);

      return NextResponse.json({ contract: updated });
    }

    if (action === "REFUND_ESCROW") {
      if (contract.employerId !== session.userId) {
        return NextResponse.json(
          { error: "Only the employer can request cancellation refund." },
          { status: 403 }
        );
      }
      if (contract.status !== "ESCROW_HELD") {
        return NextResponse.json(
          { error: "Escrow cannot be refunded in current state." },
          { status: 400 }
        );
      }

      const [updated] = await prisma.$transaction([
        prisma.contract.update({
          where: { id: contractId },
          data: { status: "CANCELLED" },
        }),
        prisma.escrowTransaction.update({
          where: { contractId },
          data: { status: "REFUNDED" },
        }),
      ]);

      return NextResponse.json({ contract: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("PATCH contract error:", error);
    return NextResponse.json(
      { error: "Failed to update contract." },
      { status: 500 }
    );
  }
}