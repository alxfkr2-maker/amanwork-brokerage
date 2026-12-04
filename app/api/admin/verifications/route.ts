import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireAdmin } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const docs = await prisma.verificationDoc.findMany({
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          role: true,
          city: true,
          country: true,
          isVerified: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ docs });
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { docId, status, adminNote, guarantorVerified } = await req.json();
  if (!docId || !["APPROVED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const existing = await prisma.verificationDoc.findUnique({
    where: { id: String(docId) },
  });

  if (!existing) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const [updatedDoc] = await prisma.$transaction([
    prisma.verificationDoc.update({
      where: { id: existing.id },
      data: {
        status,
        guarantorVerified:
          typeof guarantorVerified === "boolean"
            ? guarantorVerified
            : status === "APPROVED" && Boolean(existing.guarantorPhone),
        adminNote: adminNote ? String(adminNote).trim() : null,
      },
    }),
    prisma.user.update({
      where: { id: existing.userId },
      data: { isVerified: status === "APPROVED" },
    }),
  ]);

  await Promise.all([
    createNotification({
      userId: existing.userId,
      title: `Identity Verification ${status}`,
      message:
        status === "APPROVED"
          ? "Your identity and guarantor documents have been verified. Your Verified Badge is now active."
          : `Your verification submission was rejected.${adminNote ? ` Note: ${adminNote}` : ""}`,
      type: "VERIFICATION",
      link: "/verify",
    }),
    recordAuditLog({
      actorId: admin.id,
      action: `VERIFICATION_${status}`,
      targetType: "VerificationDoc",
      targetId: existing.id,
      metadata: { targetUserId: existing.userId, adminNote: adminNote || null },
      ipAddress: getClientIp(req),
    }),
  ]);

  return NextResponse.json({ doc: updatedDoc });
}
