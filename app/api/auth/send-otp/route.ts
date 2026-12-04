import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateOtpCode, hashOtpCode, sendOtpMessage } from "@/lib/otp";
import { isValidInternationalPhone, normalizePhone } from "@/lib/phone";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`otp:${ip}`, 15, 15 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please try again later." },
        { status: 429 }
      );
    }

    const { target, countryCode, channel, purpose } = await req.json();
    const cleanChannel = channel === "EMAIL" ? "EMAIL" : "SMS";

    const cleanTarget =
      cleanChannel === "EMAIL"
        ? String(target || "").trim().toLowerCase()
        : normalizePhone(countryCode || "+251", String(target || ""));

    if (
      cleanChannel === "EMAIL" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTarget)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (cleanChannel === "SMS" && !isValidInternationalPhone(cleanTarget)) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid international phone number (e.g., +251911223344 or +14155552671).",
        },
        { status: 400 }
      );
    }

    if (purpose !== "REGISTER" && purpose !== "RESET_PASSWORD") {
      return NextResponse.json(
        { error: "Invalid OTP purpose." },
        { status: 400 }
      );
    }

    if (!checkRateLimit(`otp-target:${cleanTarget}`, 5, 15 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Too many codes requested for this contact. Try again later." },
        { status: 429 }
      );
    }

    const legacyLocal =
      cleanChannel === "SMS" && cleanTarget.startsWith("+251")
        ? `0${cleanTarget.slice(4)}`
        : null;

    const existingUser =
      cleanChannel === "EMAIL"
        ? await prisma.user.findUnique({
            where: { email: cleanTarget },
            select: { id: true, deletedAt: true },
          })
        : await prisma.user.findFirst({
            where: {
              OR: [
                { phone: cleanTarget },
                ...(legacyLocal ? [{ phone: legacyLocal }] : []),
              ],
            },
            select: { id: true, deletedAt: true },
          });

    if (purpose === "REGISTER" && existingUser && !existingUser.deletedAt) {
      return NextResponse.json(
        { error: `This ${cleanChannel.toLowerCase()} is already registered.` },
        { status: 409 }
      );
    }

    if (purpose === "RESET_PASSWORD" && (!existingUser || existingUser.deletedAt)) {
      // Return generic success to prevent account enumeration
      return NextResponse.json({
        ok: true,
        mode: "live",
        channel: cleanChannel,
      });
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

    const code = generateOtpCode();
    const hashedCode = hashOtpCode(cleanTarget, purpose, code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Invalidate prior unused OTPs for this target & purpose
    await prisma.$transaction([
      prisma.otpCode.updateMany({
        where: { target: cleanTarget, purpose, used: false },
        data: { used: true },
      }),
      prisma.otpCode.create({
        data: {
          target: cleanTarget,
          channel: cleanChannel,
          code: hashedCode,
          purpose,
          expiresAt,
        },
      }),
    ]);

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
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to send verification code.",
      },
      { status: 500 }
    );
  }
}
