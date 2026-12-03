import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";

const ALLOWED_ROLES: Role[] = [
  "HOUSEHOLD",
  "INVESTOR_FARMER",
  "WORKER",
  "BROKER",
];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      fullName,
      phone,
      email,
      password,
      role,
      city,
      otpCode,
      otpChannel,
    } = body;

    const cleanPhone = String(phone || "").trim();
    const cleanEmail = email ? String(email).trim().toLowerCase() : null;
    const cleanOtp = String(otpCode || "").trim();
    const channel = otpChannel === "EMAIL" ? "EMAIL" : "SMS";
    const target = channel === "EMAIL" ? cleanEmail || "" : cleanPhone;

    if (!fullName || !cleanPhone || !password || !role || !cleanOtp || !target) {
      return NextResponse.json(
        { error: "All required fields including 6-digit OTP are needed." },
        { status: 400 }
      );
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Invalid account role selected." },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const validOtp = await prisma.otpCode.findFirst({
      where: {
        target,
        channel,
        code: cleanOtp,
        purpose: "REGISTER",
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!validOtp) {
      return NextResponse.json(
        { error: "Invalid or expired OTP code. Please request a new code." },
        { status: 400 }
      );
    }

    const existingPhone = await prisma.user.findUnique({
      where: { phone: cleanPhone },
    });
    if (existingPhone) {
      return NextResponse.json(
        { error: "This phone number is already registered." },
        { status: 409 }
      );
    }

    if (cleanEmail) {
      const existingEmail = await prisma.user.findUnique({
        where: { email: cleanEmail },
      });
      if (existingEmail) {
        return NextResponse.json(
          { error: "This email address is already registered." },
          { status: 409 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    const [user] = await prisma.$transaction([
      prisma.user.create({
        data: {
          fullName: String(fullName).trim(),
          phone: cleanPhone,
          email: cleanEmail,
          passwordHash,
          role: role as Role,
          city: city ? String(city).trim() : null,
        },
        select: {
          id: true,
          fullName: true,
          phone: true,
          role: true,
          isVerified: true,
        },
      }),
      prisma.otpCode.update({
        where: { id: validOtp.id },
        data: { used: true },
      }),
    ]);

    const token = createSessionToken({
      userId: user.id,
      role: user.role,
      fullName: user.fullName,
    });

    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}