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
    const { fullName, phone, password, role, city } = body;

    if (!fullName || !phone || !password || !role) {
      return NextResponse.json(
        { error: "Please fill in all required fields." },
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

    const existing = await prisma.user.findUnique({
      where: { phone: String(phone).trim() },
    });

    if (existing) {
      return NextResponse.json(
        { error: "This phone number is already registered." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    const user = await prisma.user.create({
      data: {
        fullName: String(fullName).trim(),
        phone: String(phone).trim(),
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
    });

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