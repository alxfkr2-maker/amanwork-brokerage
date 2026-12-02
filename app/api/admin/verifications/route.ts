import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

async function checkAdmin() {
  const session = await getCurrentUser();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true },
  });
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export async function GET() {
  const admin = await checkAdmin();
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
          isVerified: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ docs });
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { docId, status, adminNote } = await req.json();
  if (!docId || !["APPROVED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const existing = await prisma.verificationDoc.findUnique({
    where: { id: docId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const [updatedDoc] = await prisma.$transaction([
    prisma.verificationDoc.update({
      where: { id: docId },
      data: {
        status,
        adminNote: adminNote ? String(adminNote).trim() : null,
      },
    }),
    prisma.user.update({
      where: { id: existing.userId },
      data: { isVerified: status === "APPROVED" },
    }),
  ]);

  return NextResponse.json({ doc: updatedDoc });
}