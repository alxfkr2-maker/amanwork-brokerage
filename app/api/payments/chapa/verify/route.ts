import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function GET(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const txRef =
      searchParams.get("tx_ref") || searchParams.get("trx_ref") || "";

    if (!txRef || (!txRef.startsWith("aw-") && !txRef.startsWith("aw_"))) {
      return NextResponse.json(
        { error: "Invalid transaction reference." },
        { status: 400 }
      );
    }

    const chapaKey = process.env.CHAPA_SECRET_KEY;
    if (!chapaKey) {
      return NextResponse.json(
        { error: "CHAPA_SECRET_KEY is not configured." },
        { status: 500 }
      );
    }

    // Find escrow by exact stored paymentRef first, fallback to legacy txRef prefix
    let escrow = await prisma.escrowTransaction.findFirst({
      where: { paymentRef: txRef },
      include: { contract: true },
    });

    if (!escrow && txRef.startsWith("aw_")) {
      const legacyContractId = txRef.split("_")[1];
      if (legacyContractId) {
        const legacyContract = await prisma.contract.findUnique({
          where: { id: legacyContractId },
          include: { escrow: true },
        });
        if (legacyContract) {
          escrow = legacyContract.escrow
            ? { ...legacyContract.escrow, contract: legacyContract }
            : null;
        }
      }
    }

    if (!escrow) {
      return NextResponse.json(
        { error: "Pending escrow transaction not found for this reference." },
        { status: 404 }
      );
    }

    const contract = escrow.contract;
    const isAuthorized =
      contract.employerId === user.id ||
      user.role === "ADMIN" ||
      (user.organizationId && contract.organizationId === user.organizationId);

    if (!isAuthorized) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (escrow.status === "HELD" && escrow.verifiedAt) {
      return NextResponse.json({
        verified: true,
        alreadyVerified: true,
        contractId: contract.id,
        txRef,
      });
    }

    const verifyRes = await fetch(
      `https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`,
      {
        headers: {
          Authorization: `Bearer ${chapaKey}`,
        },
      }
    );

    const verifyData = await verifyRes.json();
    if (
      !verifyRes.ok ||
      verifyData.status !== "success" ||
      verifyData.data?.status !== "success"
    ) {
      return NextResponse.json(
        { error: "Payment not verified by Chapa." },
        { status: 400 }
      );
    }

    const paidAmount = Number(verifyData.data.amount || 0);
    const paidCurrency = String(verifyData.data.currency || "").toUpperCase();
    const providerTxId = String(
      verifyData.data.reference || verifyData.data.tx_ref || txRef
    );

    if (paidCurrency !== contract.currency) {
      return NextResponse.json(
        { error: "Currency mismatch on verified transaction." },
        { status: 400 }
      );
    }

    if (paidAmount < contract.totalEscrowAmount) {
      return NextResponse.json(
        { error: "Paid amount is less than required Escrow total." },
        { status: 400 }
      );
    }

    // Atomic idempotent confirmation
    const result = await prisma.$transaction(async (tx) => {
      const freshEscrow = await tx.escrowTransaction.findUnique({
        where: { id: escrow.id },
      });
      if (!freshEscrow || freshEscrow.status === "HELD") {
        return { updated: false };
      }

      const duplicateProviderTx = await tx.escrowTransaction.findFirst({
        where: { providerTxId, id: { not: escrow.id } },
      });
      if (duplicateProviderTx) {
        throw new Error("DUPLICATE_PROVIDER_TX");
      }

      await tx.contract.update({
        where: { id: contract.id },
        data: { status: "ESCROW_HELD" },
      });
      await tx.escrowTransaction.update({
        where: { id: escrow.id },
        data: {
          status: "HELD",
          provider: "CHAPA",
          providerTxId,
          verifiedAt: new Date(),
        },
      });
      return { updated: true };
    });

    if (result.updated) {
      await Promise.all([
        createNotification({
          userId: contract.workerId,
          title: "Escrow Funded via Chapa",
          message: `Employer funded ${contract.totalEscrowAmount.toLocaleString()} ${contract.currency} into protected Escrow. You can proceed with the contract.`,
          type: "PAYMENT",
          link: "/jobs?tab=contracts",
        }),
        recordAuditLog({
          actorId: user.id,
          action: "CHAPA_PAYMENT_VERIFIED",
          targetType: "Contract",
          targetId: contract.id,
          metadata: { txRef, providerTxId, paidAmount, paidCurrency },
          ipAddress: getClientIp(req),
        }),
      ]);
    }

    return NextResponse.json({
      verified: true,
      contractId: contract.id,
      txRef,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DUPLICATE_PROVIDER_TX") {
      return NextResponse.json(
        { error: "Duplicate payment transaction detected." },
        { status: 409 }
      );
    }
    console.error("Chapa verify error:", error);
    return NextResponse.json(
      { error: "Verification failed." },
      { status: 500 }
    );
  }
}
