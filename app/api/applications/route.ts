import { NextResponse } from "next/server";
import { ApplicationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { maskPhone } from "@/lib/phone";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function GET(req: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get("jobId");

  const applications = await prisma.jobApplication.findMany({
    where: {
      ...(jobId ? { jobId } : {}),
      OR: [
        { workerId: user.id },
        {
          job: {
            OR: [
              { employerId: user.id },
              ...(user.organizationId
                ? [{ organizationId: user.organizationId }]
                : []),
            ],
          },
        },
      ],
    },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          employerId: true,
          organizationId: true,
          wageAmount: true,
          wageUnit: true,
          currency: true,
          workersNeeded: true,
        },
      },
      worker: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          city: true,
          country: true,
          isVerified: true,
          workerProfile: {
            select: {
              category: true,
              skills: true,
              experienceYears: true,
            },
          },
          receivedReviews: { select: { rating: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const sanitized = applications.map((app) => {
    const ratings = app.worker.receivedReviews;
    const avgRating =
      ratings.length > 0
        ? Number(
            (
              ratings.reduce((s, r) => s + r.rating, 0) / ratings.length
            ).toFixed(1)
          )
        : null;

    return {
      ...app,
      worker: {
        ...app.worker,
        phone:
          app.workerId === user.id || app.status === "ACCEPTED"
            ? app.worker.phone
            : maskPhone(app.worker.phone),
        avgRating,
        reviewCount: ratings.length,
      },
    };
  });

  return NextResponse.json({ applications: sanitized });
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { jobId, coverNote, proposedWage } = await req.json();
    if (!jobId) {
      return NextResponse.json(
        { error: "Job ID is required." },
        { status: 400 }
      );
    }

    const job = await prisma.jobListing.findUnique({
      where: { id: String(jobId) },
    });

    if (!job || !job.isOpen || job.moderationStatus !== "APPROVED") {
      return NextResponse.json(
        { error: "This job is not open for applications." },
        { status: 400 }
      );
    }

    if (job.employerId === user.id) {
      return NextResponse.json(
        { error: "You cannot apply to your own job posting." },
        { status: 400 }
      );
    }

    const existing = await prisma.jobApplication.findUnique({
      where: { jobId_workerId: { jobId: job.id, workerId: user.id } },
    });

    if (existing) {
      return NextResponse.json(
        { error: "You have already applied to this job." },
        { status: 409 }
      );
    }

    const application = await prisma.jobApplication.create({
      data: {
        jobId: job.id,
        workerId: user.id,
        coverNote: coverNote ? String(coverNote).trim() : null,
        proposedWage: proposedWage ? Number(proposedWage) : job.wageAmount,
      },
    });

    await Promise.all([
      createNotification({
        userId: job.employerId,
        title: `New Applicant for ${job.title}`,
        message: `${user.fullName} applied to your job listing. Review applicants to shortlist or send a contract offer.`,
        type: "CONTRACT",
        link: "/jobs",
      }),
      recordAuditLog({
        actorId: user.id,
        action: "JOB_APPLIED",
        targetType: "JobApplication",
        targetId: application.id,
        metadata: { jobId: job.id },
        ipAddress: getClientIp(req),
      }),
    ]);

    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    console.error("POST application error:", error);
    return NextResponse.json(
      { error: "Failed to submit application." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { applicationId, status, employerNote } = await req.json();
    const validStatuses: ApplicationStatus[] = [
      "SHORTLISTED",
      "INTERVIEWING",
      "ACCEPTED",
      "REJECTED",
      "WITHDRAWN",
    ];

    if (!applicationId || !validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const application = await prisma.jobApplication.findUnique({
      where: { id: String(applicationId) },
      include: { job: true },
    });

    if (!application) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 }
      );
    }

    const isEmployerOwner =
      application.job.employerId === user.id ||
      (user.organizationId &&
        application.job.organizationId === user.organizationId);

    if (status === "WITHDRAWN") {
      if (application.workerId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else if (!isEmployerOwner && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await prisma.jobApplication.update({
      where: { id: application.id },
      data: {
        status,
        ...(employerNote !== undefined
          ? { employerNote: String(employerNote).trim() }
          : {}),
      },
    });

    if (status !== "WITHDRAWN") {
      await createNotification({
        userId: application.workerId,
        title: `Application ${status}`,
        message: `Your application for "${application.job.title}" was marked ${status}.`,
        type: "CONTRACT",
        link: "/jobs",
      });
    }

    await recordAuditLog({
      actorId: user.id,
      action: "APPLICATION_UPDATED",
      targetType: "JobApplication",
      targetId: application.id,
      metadata: { status },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ application: updated });
  } catch (error) {
    console.error("PATCH application error:", error);
    return NextResponse.json(
      { error: "Failed to update application." },
      { status: 500 }
    );
  }
}
