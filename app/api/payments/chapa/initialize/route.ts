import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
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
      where: { id: contractId },
      include: {
        employer: {
          select: { id: true, fullName: true, phone: true, email: true },
        },
      },
    });

    if (!contract || contract.employerId !== session.userId) {
      return NextResponse.json(
        { error: "Only the employer can pay for this contract." },
        { status: 403 }
      );
    }

    if (contract.status !== "PENDING_PAYMENT") {
      return NextResponse.json(
        { error: "Contract is not awaiting payment." },
        { status: 400 }
      );
    }

    const chapaKey = process.env.CHAPA_SECRET_KEY;
    if (!chapaKey) {
      return NextResponse.json({
        mode: "simulation",
        message: "CHAPA_SECRET_KEY not set in .env; falling back to simulation.",
      });
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const txRef = `aw_${contract.id}_${Date.now()}`;

    const nameParts = contract.employer.fullName.trim().split(/\s+/);
    const firstName = nameParts[0] || "AmanWork";
    const lastName = nameParts.slice(1).join(" ") || "Employer";
    const email =
      contract.employer.email || `${contract.employer.phone}@amanwork.et`;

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
          currency: "ETB",
          email,
          first_name: firstName,
          last_name: lastName,
          phone_number: contract.employer.phone,
          tx_ref: txRef,
          callback_url: `${appUrl}/api/payments/chapa/verify?tx_ref=${txRef}`,
          return_url: `${appUrl}/jobs?tab=contracts&verifyTx=${txRef}`,
          customization: {
            title: "AmanWork Escrow",
            description: "Protected wage + 10% brokerage fee",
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