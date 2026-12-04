import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/phone";
import { checkRateLimit } from "@/lib/rateLimit";
import { hashOtpCode } from "@/lib/otp";
import { getClientIp } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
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

    if (String(newPassword).length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const latestOtp = await prisma.otpCode.findFirst({
      where: {
        target: cleanTarget,
        channel: cleanChannel,
        purpose: "RESET_PASSWORD",
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!latestOtp) {
      return NextResponse.json(
        { error: "Invalid or expired reset code." },
        { status: 400 }
      );
    }

    if (latestOtp.attempts >= 5) {
      await prisma.otpCode.update({
        where: { id: latestOtp.id },
        data: { used: true },
      });
      return NextResponse.json(
        { error: "Too many wrong OTP attempts. Please request a new code." },
        { status: 429 }
      );
    }

    const expectedHash = hashOtpCode(cleanTarget, "RESET_PASSWORD", cleanOtp);
    if (latestOtp.code !== expectedHash) {
      await prisma.otpCode.update({
        where: { id: latestOtp.id },
        data: {
          attempts: { increment: 1 },
          used: latestOtp.attempts + 1 >= 5,
        },
      });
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

    if (!existingUser || existingUser.deletedAt) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: existingUser.id },
        data: {
          passwordHash,
          sessionVersion: { increment: 1 }, // Revoke all prior sessions
        },
      }),
      prisma.otpCode.update({
        where: { id: latestOtp.id },
        data: { used: true },
      }),
    ]);

    await recordAuditLog({
      actorId: existingUser.id,
      action: "PASSWORD_RESET",
      targetType: "User",
      targetId: existingUser.id,
      ipAddress: ip,
    });

    return NextResponse.json({
      ok: true,
      message: "Password reset successful. All previous sessions have been signed out.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "Failed to reset password." },
      { status: 500 }
    );
  }
}
