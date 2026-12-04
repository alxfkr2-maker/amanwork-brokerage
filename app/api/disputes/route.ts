import { NextResponse } from "next/server";
import { DisputeStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp, requireAdmin } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const disputes = await prisma.dispute.findMany({
    where:
      user.role === "ADMIN"
        ? {}
        : {
            contract: {
              OR: [
                { employerId: user.id },
                { workerId: user.id },
                ...(user.organizationId
                  ? [{ organizationId: user.organizationId }]
                  : []),
              ],
            },
          },
    include: {
      contract: {
        select: {
          id: true,
          agreedWage: true,
          totalEscrowAmount: true,
          currency: true,
          status: true,
          employer: { select: { id: true, fullName: true, phone: true } },
          worker: { select: { id: true, fullName: true, phone: true } },
        },
      },
      openedBy: { select: { id: true, fullName: true, role: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ disputes });
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { contractId, reason, evidence } = await req.json();
    if (!contractId || !reason || String(reason).trim().length < 10) {
      return NextResponse.json(
        { error: "Please provide a detailed dispute reason (at least 10 chars)." },
        { status: 400 }
      );
    }

    const contract = await prisma.contract.findUnique({
      where: { id: String(contractId) },
    });

    if (!contract) {
      return NextResponse.json({ error: "Contract not found." }, { status: 404 });
    }

    const isParty =
      contract.employerId === user.id ||
      contract.workerId === user.id ||
      (user.organizationId && contract.organizationId === user.organizationId);

    if (!isParty) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!["ESCROW_HELD", "ACTIVE"].includes(contract.status)) {
      return NextResponse.json(
        {
          error:
            "Disputes can only be opened when Escrow is held or the contract is active.",
        },
        { status: 400 }
      );
    }

    const [dispute] = await prisma.$transaction([
      prisma.dispute.create({
        data: {
          contractId: contract.id,
          openedById: user.id,
          reason: String(reason).trim(),
          evidence: evidence ? String(evidence).trim() : null,
          status: "OPEN",
        },
      }),
      prisma.contract.update({
        where: { id: contract.id },
        data: { status: "DISPUTED" },
      }),
    ]);

    const otherUserId =
      user.id === contract.workerId ? contract.employerId : contract.workerId;

    await Promise.all([
      createNotification({
        userId: otherUserId,
        title: "Dispute Opened on Contract",
        message:
          "A dispute has been submitted and Escrow is frozen pending administrator review.",
        type: "DISPUTE",
        link: "/jobs?tab=contracts",
      }),
      recordAuditLog({
        actorId: user.id,
        action: "DISPUTE_OPENED",
        targetType: "Dispute",
        targetId: dispute.id,
        metadata: { contractId: contract.id },
        ipAddress: getClientIp(req),
      }),
    ]);

    return NextResponse.json({ dispute }, { status: 201 });
  } catch (error) {
    console.error("POST dispute error:", error);
    return NextResponse.json(
      { error: "Failed to open dispute." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    const { disputeId, resolution, resolutionNote } = await req.json();
    const validResolutions: DisputeStatus[] = [
      "UNDER_REVIEW",
      "RESOLVED_RELEASE",
      "RESOLVED_REFUND",
      "RESOLVED_SPLIT",
    ];

    if (!disputeId || !validResolutions.includes(resolution)) {
      return NextResponse.json({ error: "Invalid resolution request." }, { status: 400 });
    }

    const dispute = await prisma.dispute.findUnique({
      where: { id: String(disputeId) },
      include: { contract: { include: { escrow: true } } },
    });

    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found." }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedDispute = await tx.dispute.update({
        where: { id: dispute.id },
        data: {
          status: resolution,
          resolutionNote: resolutionNote ? String(resolutionNote).trim() : null,
          resolvedById: admin.id,
          resolvedAt: resolution === "UNDER_REVIEW" ? null : new Date(),
        },
      });

      if (resolution === "RESOLVED_RELEASE" || resolution === "RESOLVED_SPLIT") {
        await tx.contract.update({
          where: { id: dispute.contractId },
          data: { status: "COMPLETED" },
        });
        if (dispute.contract.escrow) {
          await tx.escrowTransaction.update({
            where: { contractId: dispute.contractId },
            data: { status: "RELEASED", releasedAt: new Date() },
          });
        }
      } else if (resolution === "RESOLVED_REFUND") {
        await tx.contract.update({
          where: { id: dispute.contractId },
          data: {
            status: "CANCELLED",
            cancellationReason: resolutionNote || "Resolved via admin refund",
          },
        });
        if (dispute.contract.escrow) {
          await tx.escrowTransaction.update({
            where: { contractId: dispute.contractId },
            data: { status: "REFUNDED", refundedAt: new Date() },
          });
        }
      }

      return updatedDispute;
    });

    await Promise.all([
      createNotification({
        userId: dispute.contract.employerId,
        title: `Dispute Updated: ${resolution.replace("_", " ")}`,
        message:
          resolutionNote ||
          "An administrator reviewed and updated your contract dispute.",
        type: "DISPUTE",
        link: "/jobs?tab=contracts",
      }),
      createNotification({
        userId: dispute.contract.workerId,
        title: `Dispute Updated: ${resolution.replace("_", " ")}`,
        message:
          resolutionNote ||
          "An administrator reviewed and updated your contract dispute.",
        type: "DISPUTE",
        link: "/jobs?tab=contracts",
      }),
      recordAuditLog({
        actorId: admin.id,
        action: "DISPUTE_RESOLVED",
        targetType: "Dispute",
        targetId: dispute.id,
        metadata: { resolution, contractId: dispute.contractId },
        ipAddress: getClientIp(req),
      }),
    ]);

    return NextResponse.json({ dispute: updated });
  } catch (error) {
    console.error("PATCH dispute error:", error);
    return NextResponse.json(
      { error: "Failed to resolve dispute." },
      { status: 500 }
    );
  }
}
