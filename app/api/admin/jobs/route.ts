import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireAdmin } from "@/lib/auth";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const jobs = await prisma.jobListing.findMany({
    include: {
      employer: {
        select: { fullName: true, phone: true, role: true, isVerified: true },
      },
      organization: {
        select: { id: true, name: true, verificationStatus: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ jobs });
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { jobId, status } = await req.json();
  if (!jobId || !["APPROVED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const job = await prisma.jobListing.update({
    where: { id: String(jobId) },
    data: { moderationStatus: status },
  });

  await Promise.all([
    createNotification({
      userId: job.employerId,
      title: `Job Listing ${status}: ${job.title}`,
      message:
        status === "APPROVED"
          ? "Your job posting passed anti-fraud review and is now visible to workers."
          : "Your job posting was rejected during moderation review.",
      type: "INFO",
      link: "/jobs",
    }),
    recordAuditLog({
      actorId: admin.id,
      action: `JOB_${status}`,
      targetType: "JobListing",
      targetId: job.id,
      ipAddress: getClientIp(req),
    }),
  ]);

  return NextResponse.json({ job });
}
