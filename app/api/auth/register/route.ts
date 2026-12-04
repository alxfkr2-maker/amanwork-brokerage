import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  buildSessionCookieOptions,
  createSessionToken,
  getClientIp,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { isValidInternationalPhone, normalizePhone } from "@/lib/phone";
import { normalizeCurrency } from "@/lib/currency";
import { hashOtpCode } from "@/lib/otp";
import { checkRateLimit } from "@/lib/rateLimit";
import { recordAuditLog } from "@/lib/audit";

const ALLOWED_ROLES: Role[] = [
  "HOUSEHOLD",
  "INVESTOR_FARMER",
  "COMPANY",
  "WORKER",
  "BROKER",
];

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`register:${ip}`, 15, 15 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const {
      fullName,
      phone,
      countryCode,
      country,
      preferredCurrency,
      email,
      password,
      role,
      city,
      otpCode,
      otpChannel,
      consentGiven,
      companyName,
      registrationNumber,
    } = body;

    const cleanPhone = normalizePhone(countryCode || "+251", String(phone || ""));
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

    if (consentGiven !== true) {
      return NextResponse.json(
        {
          error:
            "You must agree to the Terms of Service and Privacy Policy to create an account.",
        },
        { status: 400 }
      );
    }

    if (!isValidInternationalPhone(cleanPhone)) {
      return NextResponse.json(
        { error: "Invalid international phone number format." },
        { status: 400 }
      );
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Invalid account role selected." },
        { status: 400 }
      );
    }

    if (String(password).length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    if (role === "COMPANY" && !String(companyName || "").trim()) {
      return NextResponse.json(
        { error: "Company / Organization name is required for Company accounts." },
        { status: 400 }
      );
    }

    // Verify hashed OTP with brute-force attempt limit (max 5 tries)
    const latestOtp = await prisma.otpCode.findFirst({
      where: {
        target,
        channel,
        purpose: "REGISTER",
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!latestOtp) {
      return NextResponse.json(
        { error: "Invalid or expired OTP code. Please request a new code." },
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

    const expectedHash = hashOtpCode(target, "REGISTER", cleanOtp);
    if (latestOtp.code !== expectedHash) {
      await prisma.otpCode.update({
        where: { id: latestOtp.id },
        data: {
          attempts: { increment: 1 },
          used: latestOtp.attempts + 1 >= 5,
        },
      });
      return NextResponse.json(
        { error: "Incorrect OTP code. Please check and try again." },
        { status: 400 }
      );
    }

    const legacyLocal = cleanPhone.startsWith("+251")
      ? `0${cleanPhone.slice(4)}`
      : null;

    const existingPhone = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: cleanPhone },
          ...(legacyLocal ? [{ phone: legacyLocal }] : []),
        ],
      },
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

    const passwordHash = await bcrypt.hash(String(password), 12);
    const cleanCountry = String(country || "ET")
      .trim()
      .toUpperCase()
      .slice(0, 10);
    const cleanCurrency = normalizeCurrency(preferredCurrency);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          fullName: String(fullName).trim(),
          phone: cleanPhone,
          email: cleanEmail,
          passwordHash,
          role: role as Role,
          city: city ? String(city).trim() : null,
          country: cleanCountry,
          preferredCurrency: cleanCurrency,
          consentGiven: true,
          consentAt: new Date(),
        },
      });

      if (role === "COMPANY") {
        const org = await tx.organization.create({
          data: {
            name: String(companyName).trim(),
            country: cleanCountry,
            city: city ? String(city).trim() : null,
            registrationNumber: registrationNumber
              ? String(registrationNumber).trim()
              : null,
            preferredCurrency: cleanCurrency,
            ownerId: createdUser.id,
          },
        });

        await tx.user.update({
          where: { id: createdUser.id },
          data: { organizationId: org.id },
        });
      }

      await tx.otpCode.update({
        where: { id: latestOtp.id },
        data: { used: true },
      });

      return createdUser;
    });

    await recordAuditLog({
      actorId: user.id,
      action: "USER_REGISTERED",
      targetType: "User",
      targetId: user.id,
      metadata: { role: user.role, country: cleanCountry, channel },
      ipAddress: ip,
    });

    const token = createSessionToken({
      userId: user.id,
      role: user.role,
      fullName: user.fullName,
      sessionVersion: user.sessionVersion,
    });

    const res = NextResponse.json(
      {
        user: {
          id: user.id,
          fullName: user.fullName,
          phone: user.phone,
          role: user.role,
          isVerified: user.isVerified,
        },
      },
      { status: 201 }
    );
    res.cookies.set(SESSION_COOKIE_NAME, token, buildSessionCookieOptions());

    return res;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}
