import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const txRef =
      searchParams.get("tx_ref") || searchParams.get("trx_ref") || "";

    if (!txRef || !txRef.startsWith("aw_")) {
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

    // Verify directly with Chapa server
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

    const parts = txRef.split("_");
    const contractId = parts[1];
    const paidAmount = Number(verifyData.data.amount || 0);

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
      include: { escrow: true },
    });

    if (!contract) {
      return NextResponse.json(
        { error: "Contract not found." },
        { status: 404 }
      );
    }

    if (paidAmount < contract.totalEscrowAmount) {
      return NextResponse.json(
        { error: "Paid amount is less than required Escrow total." },
        { status: 400 }
      );
    }

    if (!contract.escrow) {
      await prisma.$transaction([
        prisma.contract.update({
          where: { id: contractId },
          data: { status: "ESCROW_HELD" },
        }),
        prisma.escrowTransaction.create({
          data: {
            contractId,
            amountHeld: contract.totalEscrowAmount,
            commissionFee: contract.commissionAmount,
            paymentRef: txRef,
            status: "HELD",
          },
        }),
      ]);
    }

    return NextResponse.json({ verified: true, contractId, txRef });
  } catch (error) {
    console.error("Chapa verify error:", error);
    return NextResponse.json(
      { error: "Verification failed." },
      { status: 500 }
    );
  }
}