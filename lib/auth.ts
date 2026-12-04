import crypto from "crypto";
import { cookies } from "next/headers";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE_NAME = "amanwork_session";

const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString("hex");

function getAuthSecret(): string | null {
  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return process.env.AUTH_DEV_SECRET || `dev_${EPHEMERAL_DEV_SECRET}`;
}

export interface SessionPayload {
  userId: string;
  role: string;
  fullName: string;
  sessionVersion: number;
  exp: number;
}

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  role: Role;
  city: string | null;
  country: string;
  preferredCurrency: string;
  isVerified: boolean;
  organizationId: string | null;
  sessionVersion: number;
  consentGiven: boolean;
}

export function createSessionToken(
  payload: Omit<SessionPayload, "exp">
): string {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error(
      "AUTH_SECRET environment variable must be configured in production (min 16 chars)."
    );
  }

  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(data)
    .digest("base64url");

  return `${data}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const secret = getAuthSecret();
    if (!secret) return null;

    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [data, signature] = parts;
    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(data)
      .digest("base64url");

    const sigBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSig);

    if (
      sigBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as SessionPayload;

    if (!decoded.userId || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Fetches and validates the live database user record for the current session.
 * Enforces token revocation (sessionVersion) and soft-deletion checks.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const session = await getCurrentUser();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      fullName: true,
      phone: true,
      email: true,
      role: true,
      city: true,
      country: true,
      preferredCurrency: true,
      isVerified: true,
      organizationId: true,
      sessionVersion: true,
      consentGiven: true,
      deletedAt: true,
    },
  });

  if (!user || user.deletedAt) return null;

  // Enforce session revocation when password resets or logout-all increments sessionVersion
  const tokenVersion = session.sessionVersion ?? 1;
  if (user.sessionVersion !== tokenVersion) {
    return null;
  }

  return {
    id: user.id,
    fullName: user.fullName,
    phone: user.phone,
    email: user.email,
    role: user.role,
    city: user.city,
    country: user.country,
    preferredCurrency: user.preferredCurrency,
    isVerified: user.isVerified,
    organizationId: user.organizationId,
    sessionVersion: user.sessionVersion,
    consentGiven: user.consentGiven,
  };
}

export async function requireAdmin(): Promise<AuthenticatedUser | null> {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") || "local";
}

export function buildSessionCookieOptions(maxAgeSeconds = 60 * 60 * 24 * 7) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
