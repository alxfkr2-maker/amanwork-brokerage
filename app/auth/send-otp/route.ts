import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendOtpMessage } from "@/lib/otp";

export async function POST(req: Request) {
  try {
    const { target, channel, purpose } = await req.json();
    const cleanChannel = channel === "EMAIL" ? "EMAIL" : "SMS";
    const cleanTarget =
      cleanChannel === "EMAIL"
        ? String(target || "").trim().toLowerCase()
        : String(target || "").trim();

    if (cleanChannel === "EMAIL" && !cleanTarget.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (cleanChannel === "SMS" && cleanTarget.length < 9) {
      return NextResponse.json(
        { error: "Please enter a valid phone number." },
        { status: 400 }
      );
    }

    if (purpose !== "REGISTER" && purpose !== "RESET_PASSWORD") {
      return NextResponse.json(
        { error: "Invalid OTP purpose." },
        { status: 400 }
      );
    }

    const existingUser =
      cleanChannel === "EMAIL"
        ? await prisma.user.findUnique({
            where: { email: cleanTarget },
            select: { id: true },
          })
        : await prisma.user.findUnique({
            where: { phone: cleanTarget },
            select: { id: true },
          });

    if (purpose === "REGISTER" && existingUser) {
      return NextResponse.json(
        { error: `This ${cleanChannel.toLowerCase()} is already registered.` },
        { status: 409 }
      );
    }

    if (purpose === "RESET_PASSWORD" && !existingUser) {
      return NextResponse.json(
        { error: `No account found with this ${cleanChannel.toLowerCase()}.` },
        { status: 404 }
      );
    }

    const recent = await prisma.otpCode.findFirst({
      where: {
        target: cleanTarget,
        channel: cleanChannel,
        purpose,
        used: false,
        createdAt: { gt: new Date(Date.now() - 30 * 1000) },
      },
    });

    if (recent) {
      return NextResponse.json(
        { error: "Please wait 30 seconds before requesting another code." },
        { status: 429 }
      );
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpCode.create({
      data: {
        target: cleanTarget,
        channel: cleanChannel,
        code,
        purpose,
        expiresAt,
      },
    });

    const result = await sendOtpMessage({
      target: cleanTarget,
      channel: cleanChannel,
      code,
      purpose,
    });

    return NextResponse.json({
      ok: true,
      mode: result.mode,
      channel: cleanChannel,
      ...(result.demoCode ? { demoCode: result.demoCode } : {}),
    });
  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json(
      { error: "Failed to send verification code." },
      { status: 500 }
    );
  }
}