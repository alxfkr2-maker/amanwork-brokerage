import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [
    totalUsers,
    verifiedUsers,
    totalOrganizations,
    openDisputes,
    pendingVerifications,
    pendingJobs,
    heldAgg,
    completedAgg,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { isVerified: true, deletedAt: null } }),
    prisma.organization.count(),
    prisma.dispute.count({ where: { status: { in: ["OPEN", "UNDER_REVIEW"] } } }),
    prisma.verificationDoc.count({ where: { status: "PENDING" } }),
    prisma.jobListing.count({ where: { moderationStatus: "PENDING" } }),
    prisma.contract.aggregate({
      where: { status: { in: ["ESCROW_HELD", "ACTIVE", "DISPUTED"] } },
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
    totalOrganizations,
    openDisputes,
    pendingVerifications,
    pendingJobs,
    activeEscrowTotal: heldAgg._sum.totalEscrowAmount || 0,
    totalRevenueEarned: completedAgg._sum.commissionAmount || 0,
  });
}
