import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { normalizeCurrency } from "@/lib/currency";
import { maskPhone } from "@/lib/phone";
import { createNotification, recordAuditLog } from "@/lib/audit";

const EMPLOYER_ROLES = [
  "HOUSEHOLD",
  "INVESTOR_FARMER",
  "COMPANY",
  "BROKER",
  "ADMIN",
];

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contracts = await prisma.contract.findMany({
    where: {
      OR: [
        { employerId: user.id },
        { workerId: user.id },
        ...(user.organizationId ? [{ organizationId: user.organizationId }] : []),
      ],
    },
    include: {
      employer: { select: { id: true, fullName: true, phone: true } },
      worker: { select: { id: true, fullName: true, phone: true } },
      organization: { select: { id: true, name: true, verificationStatus: true } },
      job: { select: { title: true, workersNeeded: true } },
      escrow: true,
      disputes: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          reason: true,
          status: true,
          resolutionNote: true,
          createdAt: true,
        },
      },
      reviews: { select: { reviewerId: true, rating: true, comment: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Only reveal full counterparty phone numbers once Escrow is held / active / completed
  const sanitized = contracts.map((c) => {
    const canSeePhone = ["ESCROW_HELD", "ACTIVE", "COMPLETED", "DISPUTED"].includes(
      c.status
    );
    return {
      ...c,
      employer: {
        ...c.employer,
        phone:
          c.employerId === user.id || canSeePhone
            ? c.employer.phone
            : maskPhone(c.employer.phone),
      },
      worker: {
        ...c.worker,
        phone:
          c.workerId === user.id || canSeePhone
            ? c.worker.phone
            : maskPhone(c.worker.phone),
      },
    };
  });

  return NextResponse.json({ contracts: sanitized, currentUserId: user.id });
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Please login first." }, { status: 401 });
    }

    if (!EMPLOYER_ROLES.includes(user.role)) {
      return NextResponse.json(
        {
          error:
            "Only employers, companies, or brokers can initiate contract offers. Workers can apply to jobs instead.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      workerId,
      jobId,
      applicationId,
      agreedWage,
      currency,
      scopeOfWork,
      startDate,
      endDate,
    } = body;

    if (!workerId) {
      return NextResponse.json(
        { error: "Target worker ID is required." },
        { status: 400 }
      );
    }

    if (workerId === user.id) {
      return NextResponse.json(
        { error: "You cannot create a contract with yourself." },
        { status: 400 }
      );
    }

    const workerUser = await prisma.user.findUnique({
      where: { id: String(workerId) },
      select: { id: true, fullName: true, role: true, deletedAt: true },
    });

    if (!workerUser || workerUser.deletedAt) {
      return NextResponse.json(
        { error: "Selected worker account does not exist." },
        { status: 404 }
      );
    }

    let finalWage = Number(agreedWage);
    let finalCurrency = normalizeCurrency(currency || user.preferredCurrency);
    let verifiedJobId: string | null = null;
    let verifiedOrgId: string | null = user.organizationId || null;

    if (jobId) {
      const job = await prisma.jobListing.findUnique({
        where: { id: String(jobId) },
      });
      if (!job || job.moderationStatus !== "APPROVED") {
        return NextResponse.json(
          { error: "Job is not available or not yet approved." },
          { status: 400 }
        );
      }

      const ownsJob =
        job.employerId === user.id ||
        (user.organizationId && job.organizationId === user.organizationId);
      if (!ownsJob && user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "You do not have permission to hire for this job listing." },
          { status: 403 }
        );
      }

      verifiedJobId = job.id;
      verifiedOrgId = job.organizationId || verifiedOrgId;
      finalCurrency = job.currency;
      if (!finalWage || finalWage <= 0) {
        finalWage = job.wageAmount * job.workersNeeded;
      }
    }

    if (!Number.isFinite(finalWage) || finalWage <= 0) {
      return NextResponse.json(
        { error: "A valid positive agreed wage is required." },
        { status: 400 }
      );
    }

    const commissionRate = 0.1;
    const commissionAmount = Math.round(finalWage * commissionRate * 100) / 100;
    const totalEscrowAmount =
      Math.round((finalWage + commissionAmount) * 100) / 100;

    const contract = await prisma.$transaction(async (tx) => {
      if (applicationId) {
        const app = await tx.jobApplication.findUnique({
          where: { id: String(applicationId) },
          include: { job: true },
        });
        if (
          !app ||
          app.workerId !== workerUser.id ||
          (verifiedJobId && app.jobId !== verifiedJobId)
        ) {
          throw new Error("INVALID_APPLICATION");
        }
        await tx.jobApplication.update({
          where: { id: app.id },
          data: { status: "ACCEPTED" },
        });
      }

      return tx.contract.create({
        data: {
          employerId: user.id,
          workerId: workerUser.id,
          organizationId: verifiedOrgId,
          jobId: verifiedJobId,
          currency: finalCurrency,
          agreedWage: finalWage,
          commissionRate,
          commissionAmount,
          totalEscrowAmount,
          scopeOfWork: scopeOfWork ? String(scopeOfWork).trim() : null,
          startDate: startDate ? new Date(startDate) : null,
          endDate: endDate ? new Date(endDate) : null,
          employerAcceptedAt: new Date(),
          status: "PENDING_ACCEPTANCE",
        },
      });
    });

    await Promise.all([
      createNotification({
        userId: workerUser.id,
        title: "New Contract Offer Received",
        message: `${user.fullName} offered you a contract for ${finalWage.toLocaleString()} ${finalCurrency}. Review and accept the digital agreement.`,
        type: "CONTRACT",
        link: "/jobs?tab=contracts",
      }),
      recordAuditLog({
        actorId: user.id,
        action: "CONTRACT_OFFERED",
        targetType: "Contract",
        targetId: contract.id,
        metadata: {
          workerId: workerUser.id,
          agreedWage: finalWage,
          currency: finalCurrency,
        },
        ipAddress: getClientIp(req),
      }),
    ]);

    return NextResponse.json({ contract }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_APPLICATION") {
      return NextResponse.json(
        { error: "Invalid job application selected." },
        { status: 400 }
      );
    }
    console.error("POST contract error:", error);
    return NextResponse.json(
      { error: "Failed to create contract." },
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

    const { contractId, action, method, paymentRef, cancellationReason } =
      await req.json();

    if (!contractId || !action) {
      return NextResponse.json(
        { error: "contractId and action are required." },
        { status: 400 }
      );
    }

    const contract = await prisma.contract.findUnique({
      where: { id: String(contractId) },
      include: { escrow: true },
    });

    if (!contract) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    const isEmployer =
      contract.employerId === user.id ||
      (user.organizationId &&
        contract.organizationId === user.organizationId &&
        user.role === "COMPANY");
    const isWorker = contract.workerId === user.id;

    if (action === "ACCEPT_CONTRACT") {
      if (!isWorker) {
        return NextResponse.json(
          { error: "Only the assigned worker can accept this contract." },
          { status: 403 }
        );
      }
      if (contract.status !== "PENDING_ACCEPTANCE") {
        return NextResponse.json(
          { error: "Contract is not awaiting worker acceptance." },
          { status: 400 }
        );
      }

      const now = new Date();
      const updated = await prisma.contract.update({
        where: { id: contract.id },
        data: {
          workerAcceptedAt: now,
          lockedAt: now,
          status: "PENDING_PAYMENT",
        },
      });

      await Promise.all([
        createNotification({
          userId: contract.employerId,
          title: "Contract Accepted by Worker",
          message:
            "The worker accepted the digital terms. Please fund Escrow to activate the contract.",
          type: "CONTRACT",
          link: "/jobs?tab=contracts",
        }),
        recordAuditLog({
          actorId: user.id,
          action: "CONTRACT_ACCEPTED",
          targetType: "Contract",
          targetId: contract.id,
          ipAddress: getClientIp(req),
        }),
      ]);

      return NextResponse.json({ contract: updated });
    }

    if (action === "DECLINE_CONTRACT") {
      if (!isWorker && !isEmployer) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (contract.status !== "PENDING_ACCEPTANCE") {
        return NextResponse.json(
          { error: "Only pending offers can be declined here." },
          { status: 400 }
        );
      }

      const updated = await prisma.contract.update({
        where: { id: contract.id },
        data: {
          status: "CANCELLED",
          cancellationReason: cancellationReason
            ? String(cancellationReason).trim()
            : "Declined prior to acceptance",
          cancelledById: user.id,
        },
      });

      await recordAuditLog({
        actorId: user.id,
        action: "CONTRACT_DECLINED",
        targetType: "Contract",
        targetId: contract.id,
        ipAddress: getClientIp(req),
      });

      return NextResponse.json({ contract: updated });
    }

    if (action === "SUBMIT_MANUAL_PAYMENT") {
      if (!isEmployer) {
        return NextResponse.json(
          { error: "Only the employer can submit payment proof." },
          { status: 403 }
        );
      }
      if (contract.status !== "PENDING_PAYMENT") {
        return NextResponse.json(
          {
            error:
              "Contract must be accepted by the worker and awaiting payment.",
          },
          { status: 400 }
        );
      }

      const cleanRef = String(paymentRef || "").trim();
      const cleanMethod = String(method || "TELEBIRR").trim().toUpperCase();
      if (cleanRef.length < 4) {
        return NextResponse.json(
          { error: "Please enter a valid Transaction Reference number." },
          { status: 400 }
        );
      }

      const formattedRef = `${cleanMethod}: ${cleanRef}`;
      const duplicateRef = await prisma.escrowTransaction.findFirst({
        where: {
          paymentRef: formattedRef,
          contractId: { not: contract.id },
        },
      });
      if (duplicateRef) {
        return NextResponse.json(
          { error: "This payment reference has already been submitted for another contract." },
          { status: 409 }
        );
      }

      const [updated] = await prisma.$transaction([
        prisma.contract.update({
          where: { id: contract.id },
          data: { status: "PAYMENT_REVIEW" },
        }),
        prisma.escrowTransaction.upsert({
          where: { contractId: contract.id },
          update: {
            currency: contract.currency,
            amountHeld: contract.totalEscrowAmount,
            commissionFee: contract.commissionAmount,
            provider: cleanMethod,
            paymentRef: formattedRef,
            status: "PENDING_CONFIRM",
          },
          create: {
            contractId: contract.id,
            currency: contract.currency,
            amountHeld: contract.totalEscrowAmount,
            commissionFee: contract.commissionAmount,
            provider: cleanMethod,
            paymentRef: formattedRef,
            status: "PENDING_CONFIRM",
          },
        }),
      ]);

      await recordAuditLog({
        actorId: user.id,
        action: "MANUAL_PAYMENT_SUBMITTED",
        targetType: "Contract",
        targetId: contract.id,
        metadata: { method: cleanMethod, paymentRef: cleanRef },
        ipAddress: getClientIp(req),
      });

      return NextResponse.json({ contract: updated });
    }

    if (action === "PAY_ESCROW") {
      // Simulation mode is strictly disallowed in production
      if (
        process.env.NODE_ENV === "production" ||
        process.env.ALLOW_PAYMENT_SIMULATION !== "true"
      ) {
        return NextResponse.json(
          {
            error:
              "Payment simulation is disabled in production. Use Chapa checkout or submit a bank/Telebirr reference.",
          },
          { status: 403 }
        );
      }
      if (!isEmployer) {
        return NextResponse.json(
          { error: "Only the employer can pay into Escrow." },
          { status: 403 }
        );
      }
      if (contract.status !== "PENDING_PAYMENT") {
        return NextResponse.json(
          { error: "Contract is not awaiting payment." },
          { status: 400 }
        );
      }

      const simRef = `SIM-${contract.id.slice(-6)}-${Date.now()}`;
      const [updated] = await prisma.$transaction([
        prisma.contract.update({
          where: { id: contract.id },
          data: { status: "ESCROW_HELD" },
        }),
        prisma.escrowTransaction.upsert({
          where: { contractId: contract.id },
          update: {
            currency: contract.currency,
            amountHeld: contract.totalEscrowAmount,
            commissionFee: contract.commissionAmount,
            provider: "SIMULATION",
            paymentRef: simRef,
            status: "HELD",
            verifiedAt: new Date(),
          },
          create: {
            contractId: contract.id,
            currency: contract.currency,
            amountHeld: contract.totalEscrowAmount,
            commissionFee: contract.commissionAmount,
            provider: "SIMULATION",
            paymentRef: simRef,
            status: "HELD",
            verifiedAt: new Date(),
          },
        }),
      ]);

      return NextResponse.json({ contract: updated });
    }

    if (action === "MARK_ACTIVE") {
      if (!isEmployer && !isWorker) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (contract.status !== "ESCROW_HELD") {
        return NextResponse.json(
          { error: "Contract must have confirmed Escrow before starting." },
          { status: 400 }
        );
      }

      const updated = await prisma.contract.update({
        where: { id: contract.id },
        data: { status: "ACTIVE" },
      });

      await recordAuditLog({
        actorId: user.id,
        action: "CONTRACT_MARKED_ACTIVE",
        targetType: "Contract",
        targetId: contract.id,
        ipAddress: getClientIp(req),
      });

      return NextResponse.json({ contract: updated });
    }

    if (action === "RELEASE_ESCROW") {
      if (!isEmployer) {
        return NextResponse.json(
          { error: "Only the employer can confirm & release Escrow funds." },
          { status: 403 }
        );
      }
      if (!["ESCROW_HELD", "ACTIVE"].includes(contract.status)) {
        return NextResponse.json(
          { error: "No held Escrow funds available to release." },
          { status: 400 }
        );
      }

      const [updated] = await prisma.$transaction([
        prisma.contract.update({
          where: { id: contract.id },
          data: { status: "COMPLETED" },
        }),
        prisma.escrowTransaction.update({
          where: { contractId: contract.id },
          data: { status: "RELEASED", releasedAt: new Date() },
        }),
      ]);

      await Promise.all([
        createNotification({
          userId: contract.workerId,
          title: "Contract Completed & Funds Released",
          message: `Escrow for ${contract.agreedWage.toLocaleString()} ${contract.currency} has been released. You can now rate the employer.`,
          type: "PAYMENT",
          link: "/jobs?tab=contracts",
        }),
        recordAuditLog({
          actorId: user.id,
          action: "ESCROW_RELEASED",
          targetType: "Contract",
          targetId: contract.id,
          ipAddress: getClientIp(req),
        }),
      ]);

      return NextResponse.json({ contract: updated });
    }

    if (action === "REFUND_ESCROW") {
      if (!isEmployer) {
        return NextResponse.json(
          { error: "Only the employer can request pre-arrival cancellation refund." },
          { status: 403 }
        );
      }
      if (contract.status === "ACTIVE") {
        return NextResponse.json(
          {
            error:
              "Work has already started (ACTIVE). Please open a Dispute so an administrator can review evidence.",
          },
          { status: 400 }
        );
      }
      if (contract.status !== "ESCROW_HELD") {
        return NextResponse.json(
          { error: "Escrow cannot be refunded in current state." },
          { status: 400 }
        );
      }

      const [updated] = await prisma.$transaction([
        prisma.contract.update({
          where: { id: contract.id },
          data: {
            status: "CANCELLED",
            cancellationReason: cancellationReason
              ? String(cancellationReason).trim()
              : "Cancelled prior to worker arrival",
            cancelledById: user.id,
          },
        }),
        prisma.escrowTransaction.update({
          where: { contractId: contract.id },
          data: { status: "REFUNDED", refundedAt: new Date() },
        }),
      ]);

      await Promise.all([
        createNotification({
          userId: contract.workerId,
          title: "Contract Cancelled Before Start",
          message:
            "The employer cancelled the contract before arrival and Escrow was marked for refund.",
          type: "CONTRACT",
          link: "/jobs?tab=contracts",
        }),
        recordAuditLog({
          actorId: user.id,
          action: "ESCROW_REFUNDED",
          targetType: "Contract",
          targetId: contract.id,
          ipAddress: getClientIp(req),
        }),
      ]);

      return NextResponse.json({ contract: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("PATCH contract error:", error);
    return NextResponse.json(
      { error: "Failed to update contract." },
      { status: 500 }
    );
  }
}
