import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const webhookSecret = process.env.CHAPA_WEBHOOK_SECRET;
    const chapaKey = process.env.CHAPA_SECRET_KEY;

    if (!webhookSecret || !chapaKey) {
      return NextResponse.json(
        { error: "Webhook verification secrets are not configured." },
        { status: 500 }
      );
    }

    const rawBody = await req.text();
    const signature =
      req.headers.get("chapa-signature") ||
      req.headers.get("x-chapa-signature") ||
      "";

    const expectedSig = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(signature);
    const expectedBuf = Buffer.from(expectedSig);

    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      await recordAuditLog({
        action: "CHAPA_WEBHOOK_INVALID_SIGNATURE",
        targetType: "EscrowTransaction",
        ipAddress: getClientIp(req),
      });
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const event = JSON.parse(rawBody);
    const txRef = String(event.tx_ref || event.trx_ref || "").trim();
    if (!txRef) {
      return NextResponse.json({ error: "Missing tx_ref" }, { status: 400 });
    }

    // Re-verify directly with Chapa API before updating state
    const verifyRes = await fetch(
      `https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`,
      {
        headers: { Authorization: `Bearer ${chapaKey}` },
      }
    );
    const verifyData = await verifyRes.json();

    if (
      !verifyRes.ok ||
      verifyData.status !== "success" ||
      verifyData.data?.status !== "success"
    ) {
      return NextResponse.json(
        { error: "Transaction not confirmed by Chapa." },
        { status: 400 }
      );
    }

    const escrow = await prisma.escrowTransaction.findFirst({
      where: { paymentRef: txRef },
      include: { contract: true },
    });

    if (!escrow) {
      return NextResponse.json({ ok: true, ignored: "unknown_tx_ref" });
    }

    if (escrow.status === "HELD" && escrow.verifiedAt) {
      return NextResponse.json({ ok: true, idempotent: true });
    }

    const paidAmount = Number(verifyData.data.amount || 0);
    const paidCurrency = String(verifyData.data.currency || "").toUpperCase();
    const providerTxId = String(
      verifyData.data.reference || verifyData.data.tx_ref || txRef
    );

    if (
      paidCurrency !== escrow.contract.currency ||
      paidAmount < escrow.contract.totalEscrowAmount
    ) {
      return NextResponse.json(
        { error: "Amount or currency mismatch." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const fresh = await tx.escrowTransaction.findUnique({
        where: { id: escrow.id },
      });
      if (!fresh || fresh.status === "HELD") return;

      await tx.contract.update({
        where: { id: escrow.contractId },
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
    });

    await Promise.all([
      createNotification({
        userId: escrow.contract.workerId,
        title: "Escrow Confirmed",
        message: `Chapa confirmed Escrow funding of ${escrow.contract.totalEscrowAmount.toLocaleString()} ${escrow.contract.currency}.`,
        type: "PAYMENT",
        link: "/jobs?tab=contracts",
      }),
      recordAuditLog({
        action: "CHAPA_WEBHOOK_CONFIRMED",
        targetType: "Contract",
        targetId: escrow.contractId,
        metadata: { txRef, providerTxId, paidAmount, paidCurrency },
        ipAddress: getClientIp(req),
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Chapa webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
