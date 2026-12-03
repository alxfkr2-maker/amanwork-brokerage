import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/phone";
import { checkRateLimit } from "@/lib/rateLimit";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    if (!checkRateLimit(`reset:${ip}`, 10, 15 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Too many reset attempts. Please try again later." },
        { status: 429 }
      );
    }

    const { target, countryCode, channel, otpCode, newPassword } =
      await req.json();
    const cleanChannel = channel === "EMAIL" ? "EMAIL" : "SMS";
    const cleanTarget =
      cleanChannel === "EMAIL"
        ? String(target || "").trim().toLowerCase()
        : normalizePhone(countryCode || "+251", String(target || ""));
    const cleanOtp = String(otpCode || "").trim();

    if (!cleanTarget || !cleanOtp || !newPassword) {
      return NextResponse.json(
        { error: "Phone/Email, OTP code, and new password are required." },
        { status: 400 }
      );
    }

    if (String(newPassword).length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const validOtp = await prisma.otpCode.findFirst({
      where: {
        target: cleanTarget,
        channel: cleanChannel,
        code: cleanOtp,
        purpose: "RESET_PASSWORD",
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!validOtp) {
      return NextResponse.json(
        { error: "Invalid or expired reset code." },
        { status: 400 }
      );
    }

    const legacyLocal =
      cleanChannel === "SMS" && cleanTarget.startsWith("+251")
        ? `0${cleanTarget.slice(4)}`
        : null;

    const existingUser =
      cleanChannel === "EMAIL"
        ? await prisma.user.findUnique({ where: { email: cleanTarget } })
        : await prisma.user.findFirst({
            where: {
              OR: [
                { phone: cleanTarget },
                ...(legacyLocal ? [{ phone: legacyLocal }] : []),
              ],
            },
          });

    if (!existingUser) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: existingUser.id },
        data: { passwordHash },
      }),
      prisma.otpCode.update({
        where: { id: validOtp.id },
        data: { used: true },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      message: "Password reset successful. You can now sign in.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "Failed to reset password." },
      { status: 500 }
    );
  }
}