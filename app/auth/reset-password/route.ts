import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { target, channel, otpCode, newPassword } = await req.json();
    const cleanChannel = channel === "EMAIL" ? "EMAIL" : "SMS";
    const cleanTarget =
      cleanChannel === "EMAIL"
        ? String(target || "").trim().toLowerCase()
        : String(target || "").trim();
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

    const passwordHash = await bcrypt.hash(String(newPassword), 10);

    await prisma.$transaction([
      cleanChannel === "EMAIL"
        ? prisma.user.update({
            where: { email: cleanTarget },
            data: { passwordHash },
          })
        : prisma.user.update({
            where: { phone: cleanTarget },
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