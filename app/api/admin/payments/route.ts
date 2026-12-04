import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireAdmin } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const payments = await prisma.contract.findMany({
    where: { status: "PAYMENT_REVIEW" },
    include: {
      employer: { select: { fullName: true, phone: true } },
      worker: { select: { fullName: true, phone: true } },
      escrow: true,
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ payments });
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { contractId, decision } = await req.json();
  if (!contractId || !["CONFIRM", "REJECT"].includes(decision)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const contract = await prisma.contract.findUnique({
    where: { id: String(contractId) },
    include: { escrow: true },
  });

  if (!contract || contract.status !== "PAYMENT_REVIEW") {
    return NextResponse.json(
      { error: "Contract is not awaiting payment verification." },
      { status: 400 }
    );
  }

  if (decision === "CONFIRM") {
    await prisma.$transaction([
      prisma.contract.update({
        where: { id: contract.id },
        data: { status: "ESCROW_HELD" },
      }),
      prisma.escrowTransaction.update({
        where: { contractId: contract.id },
        data: { status: "HELD", verifiedAt: new Date() },
      }),
    ]);

    await Promise.all([
      createNotification({
        userId: contract.employerId,
        title: "Escrow Payment Confirmed",
        message: `Your payment proof for ${contract.totalEscrowAmount.toLocaleString()} ${contract.currency} was verified.`,
        type: "PAYMENT",
        link: "/jobs?tab=contracts",
      }),
      createNotification({
        userId: contract.workerId,
        title: "Escrow Confirmed — Safe to Begin",
        message: `Employer payment of ${contract.totalEscrowAmount.toLocaleString()} ${contract.currency} is now confirmed in Escrow.`,
        type: "PAYMENT",
        link: "/jobs?tab=contracts",
      }),
    ]);
  } else {
    await prisma.$transaction([
      prisma.contract.update({
        where: { id: contract.id },
        data: { status: "PENDING_PAYMENT" },
      }),
      prisma.escrowTransaction.deleteMany({
        where: { contractId: contract.id },
      }),
    ]);

    await createNotification({
      userId: contract.employerId,
      title: "Manual Payment Proof Rejected",
      message:
        "The payment reference could not be verified. Please verify your transfer reference and resubmit.",
      type: "PAYMENT",
      link: "/jobs?tab=contracts",
    });
  }

  await recordAuditLog({
    actorId: admin.id,
    action: `MANUAL_PAYMENT_${decision}`,
    targetType: "Contract",
    targetId: contract.id,
    metadata: { paymentRef: contract.escrow?.paymentRef || null },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
