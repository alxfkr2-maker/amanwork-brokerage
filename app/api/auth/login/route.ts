import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  buildSessionCookieOptions,
  createSessionToken,
  getClientIp,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { checkRateLimit } from "@/lib/rateLimit";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`login:${ip}`, 15, 15 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait 15 minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { phone, email, countryCode, password } = body;
    const rawIdentifier = String(phone || email || "").trim();

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { error: "Phone number (or email) and password are required." },
        { status: 400 }
      );
    }

    const isEmailLogin = rawIdentifier.includes("@");
    let user = null;

    if (isEmailLogin) {
      user = await prisma.user.findUnique({
        where: { email: rawIdentifier.toLowerCase() },
      });
    } else {
      const cleanPhone = normalizePhone(countryCode || "+251", rawIdentifier);
      const legacyLocal = cleanPhone.startsWith("+251")
        ? `0${cleanPhone.slice(4)}`
        : null;

      user = await prisma.user.findFirst({
        where: {
          OR: [
            { phone: cleanPhone },
            ...(legacyLocal ? [{ phone: legacyLocal }] : []),
          ],
        },
      });
    }

    if (!user || user.deletedAt) {
      return NextResponse.json(
        { error: "Invalid credentials." },
        { status: 401 }
      );
    }

    const isValid = await bcrypt.compare(String(password), user.passwordHash);
    if (!isValid) {
      await recordAuditLog({
        actorId: user.id,
        action: "USER_LOGIN_FAILED",
        targetType: "User",
        targetId: user.id,
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Invalid credentials." },
        { status: 401 }
      );
    }

    const token = createSessionToken({
      userId: user.id,
      role: user.role,
      fullName: user.fullName,
      sessionVersion: user.sessionVersion,
    });

    await recordAuditLog({
      actorId: user.id,
      action: "USER_LOGIN",
      targetType: "User",
      targetId: user.id,
      ipAddress: ip,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        isVerified: user.isVerified,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, buildSessionCookieOptions());
    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
