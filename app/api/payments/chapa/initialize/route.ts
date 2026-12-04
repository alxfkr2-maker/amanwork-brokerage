import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { getCurrencyInfo } from "@/lib/currency";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { contractId } = await req.json();
    if (!contractId) {
      return NextResponse.json(
        { error: "Contract ID is required." },
        { status: 400 }
      );
    }

    const contract = await prisma.contract.findUnique({
      where: { id: String(contractId) },
      include: {
        employer: {
          select: { id: true, fullName: true, phone: true, email: true },
        },
      },
    });

    const isAuthorizedEmployer =
      contract &&
      (contract.employerId === user.id ||
        (user.organizationId && contract.organizationId === user.organizationId));

    if (!contract || !isAuthorizedEmployer) {
      return NextResponse.json(
        { error: "Only the employer can pay for this contract." },
        { status: 403 }
      );
    }

    if (contract.status !== "PENDING_PAYMENT") {
      return NextResponse.json(
        {
          error:
            "Contract must be accepted by the worker and awaiting payment before checkout.",
        },
        { status: 400 }
      );
    }

    const currencyInfo = getCurrencyInfo(contract.currency);
    if (!currencyInfo.chapaSupported) {
      return NextResponse.json(
        {
          error: `Chapa online checkout currently supports ETB and USD only (contract is in ${contract.currency}). Use bank transfer verification or create the contract in ETB/USD.`,
        },
        { status: 400 }
      );
    }

    const chapaKey = process.env.CHAPA_SECRET_KEY;
    if (!chapaKey) {
      if (
        process.env.NODE_ENV !== "production" &&
        process.env.ALLOW_PAYMENT_SIMULATION === "true"
      ) {
        return NextResponse.json({
          mode: "simulation",
          message:
            "CHAPA_SECRET_KEY not set; development simulation mode enabled.",
        });
      }
      return NextResponse.json(
        {
          error:
            "Online card/Chapa checkout is not configured on this server. Please submit a Telebirr or bank transfer reference instead.",
        },
        { status: 503 }
      );
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const txRef = `aw-${contract.id}-${crypto.randomUUID().slice(0, 8)}`;

    const nameParts = contract.employer.fullName.trim().split(/\s+/);
    const firstName = nameParts[0] || "AmanWork";
    const lastName = nameParts.slice(1).join(" ") || "Employer";
    const safePhoneDigits = contract.employer.phone.replace(/\D/g, "");
    const email =
      contract.employer.email || `user-${safePhoneDigits}@amanwork.app`;

    // Record pending Chapa reference before redirect so verify & webhook can match deterministically
    await prisma.escrowTransaction.upsert({
      where: { contractId: contract.id },
      update: {
        currency: contract.currency,
        amountHeld: contract.totalEscrowAmount,
        commissionFee: contract.commissionAmount,
        provider: "CHAPA",
        paymentRef: txRef,
        status: "PENDING_CONFIRM",
      },
      create: {
        contractId: contract.id,
        currency: contract.currency,
        amountHeld: contract.totalEscrowAmount,
        commissionFee: contract.commissionAmount,
        provider: "CHAPA",
        paymentRef: txRef,
        status: "PENDING_CONFIRM",
      },
    });

    const chapaRes = await fetch(
      "https://api.chapa.co/v1/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${chapaKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: String(contract.totalEscrowAmount),
          currency: contract.currency,
          email,
          first_name: firstName,
          last_name: lastName,
          phone_number: contract.employer.phone,
          tx_ref: txRef,
          callback_url: `${appUrl}/api/payments/chapa/webhook`,
          return_url: `${appUrl}/jobs?tab=contracts&verifyTx=${txRef}`,
          customization: {
            title: "AmanWork Escrow",
            description: "Protected wage + 10% employer service fee",
          },
        }),
      }
    );

    const chapaData = await chapaRes.json();
    if (!chapaRes.ok || chapaData.status !== "success") {
      console.error("Chapa init error:", chapaData);
      return NextResponse.json(
        { error: chapaData.message || "Failed to initialize Chapa payment." },
        { status: 502 }
      );
    }

    await recordAuditLog({
      actorId: user.id,
      action: "CHAPA_CHECKOUT_INITIALIZED",
      targetType: "Contract",
      targetId: contract.id,
      metadata: { txRef, currency: contract.currency, amount: contract.totalEscrowAmount },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      mode: "live",
      checkoutUrl: chapaData.data.checkout_url,
      txRef,
    });
  } catch (error) {
    console.error("Chapa initialize error:", error);
    return NextResponse.json(
      { error: "Payment initialization failed." },
      { status: 500 }
    );
  }
}
