import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

async function checkAdmin() {
  const session = await getCurrentUser();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true },
  });
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export async function GET() {
  const admin = await checkAdmin();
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
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { contractId, decision } = await req.json();
  if (!contractId || !["CONFIRM", "REJECT"].includes(decision)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (decision === "CONFIRM") {
    await prisma.$transaction([
      prisma.contract.update({
        where: { id: contractId },
        data: { status: "ESCROW_HELD" },
      }),
      prisma.escrowTransaction.update({
        where: { contractId },
        data: { status: "HELD" },
      }),
    ]);
  } else {
    await prisma.$transaction([
      prisma.contract.update({
        where: { id: contractId },
        data: { status: "PENDING_PAYMENT" },
      }),
      prisma.escrowTransaction.deleteMany({
        where: { contractId },
      }),
    ]);
  }

  return NextResponse.json({ ok: true });
}