import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireAdmin } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const companies = await prisma.organization.findMany({
    include: {
      owner: {
        select: { id: true, fullName: true, phone: true, email: true },
      },
      _count: { select: { members: true, jobs: true, contracts: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ companies });
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { organizationId, status, adminNote } = await req.json();
  if (!organizationId || !["APPROVED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const org = await prisma.organization.update({
    where: { id: String(organizationId) },
    data: {
      verificationStatus: status,
      adminNote: adminNote ? String(adminNote).trim() : null,
    },
  });

  await Promise.all([
    createNotification({
      userId: org.ownerId,
      title: `Company Verification ${status}`,
      message:
        status === "APPROVED"
          ? `${org.name} is now verified for enterprise recruitment on AmanWork.`
          : `${org.name} verification was rejected.${adminNote ? ` Note: ${adminNote}` : ""}`,
      type: "VERIFICATION",
      link: "/company",
    }),
    recordAuditLog({
      actorId: admin.id,
      action: `ORGANIZATION_${status}`,
      targetType: "Organization",
      targetId: org.id,
      metadata: { adminNote: adminNote || null },
      ipAddress: getClientIp(req),
    }),
  ]);

  return NextResponse.json({ organization: org });
}
