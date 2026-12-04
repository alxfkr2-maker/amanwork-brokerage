import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  buildSessionCookieOptions,
  getAuthenticatedUser,
  getClientIp,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { password } = await req.json();
    if (!password) {
      return NextResponse.json(
        { error: "Please enter your password to confirm account deletion." },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, passwordHash: true, phone: true, email: true },
    });

    if (!dbUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const valid = await bcrypt.compare(String(password), dbUser.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Incorrect password." },
        { status: 401 }
      );
    }

    // Prevent deletion if active/escrow-held/disputed contracts exist
    const activeContracts = await prisma.contract.count({
      where: {
        OR: [{ employerId: user.id }, { workerId: user.id }],
        status: {
          in: ["PAYMENT_REVIEW", "ESCROW_HELD", "ACTIVE", "DISPUTED"],
        },
      },
    });

    if (activeContracts > 0) {
      return NextResponse.json(
        {
          error:
            "You have active, funded, or disputed contracts. Complete or resolve them before deleting your account.",
        },
        { status: 409 }
      );
    }

    const now = new Date();
    const anonymizedPhone = `deleted_${user.id}`;

    // Anonymize PII & delete uploaded ID images while preserving legally required financial/contract audit records
    await prisma.$transaction([
      prisma.verificationDoc.deleteMany({ where: { userId: user.id } }),
      prisma.workerProfile.deleteMany({ where: { userId: user.id } }),
      prisma.notification.deleteMany({ where: { userId: user.id } }),
      prisma.jobListing.updateMany({
        where: { employerId: user.id },
        data: { isOpen: false },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: {
          fullName: "Deleted User",
          phone: anonymizedPhone,
          email: null,
          city: null,
          passwordHash: "ANONYMIZED",
          isVerified: false,
          consentGiven: false,
          deletedAt: now,
          anonymizedAt: now,
          sessionVersion: { increment: 1 },
        },
      }),
    ]);

    await recordAuditLog({
      actorId: user.id,
      action: "PRIVACY_ACCOUNT_DELETED_ANONYMIZED",
      targetType: "User",
      targetId: user.id,
      ipAddress: getClientIp(req),
    });

    const res = NextResponse.json({
      ok: true,
      message:
        "Your personal profile and verification documents have been removed. Financial/contract records remain anonymized per legal retention obligations.",
    });
    res.cookies.set(SESSION_COOKIE_NAME, "", buildSessionCookieOptions(0));
    return res;
  } catch (error) {
    console.error("Privacy delete error:", error);
    return NextResponse.json(
      { error: "Failed to delete account." },
      { status: 500 }
    );
  }
}
