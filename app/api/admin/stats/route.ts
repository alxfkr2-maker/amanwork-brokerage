import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { role: true },
  });
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [totalUsers, verifiedUsers, heldAgg, completedAgg] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isVerified: true } }),
    prisma.contract.aggregate({
      where: { status: "ESCROW_HELD" },
      _sum: { totalEscrowAmount: true },
    }),
    prisma.contract.aggregate({
      where: { status: "COMPLETED" },
      _sum: { commissionAmount: true },
    }),
  ]);

  return NextResponse.json({
    totalUsers,
    verifiedUsers,
    activeEscrowTotal: heldAgg._sum.totalEscrowAmount || 0,
    totalRevenueEarned: completedAgg._sum.commissionAmount || 0,
  });
}