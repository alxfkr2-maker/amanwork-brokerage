import { NextResponse } from "next/server";
import { SubscriptionPlan } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { normalizeCurrency } from "@/lib/currency";
import { normalizePhone } from "@/lib/phone";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!user.organizationId) {
    return NextResponse.json({ organization: null });
  }

  // Multi-tenant isolation: only fetch the organization matching user.organizationId
  const organization = await prisma.organization.findUnique({
    where: { id: user.organizationId },
    include: {
      members: {
        where: { deletedAt: null },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          isVerified: true,
        },
      },
      jobs: {
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { applications: true, contracts: true } } },
      },
      contracts: {
        orderBy: { createdAt: "desc" },
        include: {
          worker: { select: { fullName: true } },
          escrow: { select: { status: true, paymentRef: true } },
        },
      },
    },
  });

  return NextResponse.json({ organization });
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role === "WORKER") {
      return NextResponse.json(
        { error: "Worker accounts cannot create employer organizations." },
        { status: 403 }
      );
    }

    const {
      name,
      country,
      city,
      industry,
      registrationNumber,
      taxId,
      agencyLicenseNo,
      preferredCurrency,
      subscriptionPlan,
    } = await req.json();

    if (!name || String(name).trim().length < 2) {
      return NextResponse.json(
        { error: "Company name is required." },
        { status: 400 }
      );
    }

    const validPlans: SubscriptionPlan[] = ["FREE", "STARTER", "ENTERPRISE"];
    const plan: SubscriptionPlan = validPlans.includes(subscriptionPlan)
      ? subscriptionPlan
      : "FREE";

    if (user.organizationId) {
      const existingOrg = await prisma.organization.findUnique({
        where: { id: user.organizationId },
      });
      if (!existingOrg || existingOrg.ownerId !== user.id) {
        return NextResponse.json(
          { error: "Only the organization owner can update company details." },
          { status: 403 }
        );
      }

      const updated = await prisma.organization.update({
        where: { id: existingOrg.id },
        data: {
          name: String(name).trim(),
          country: String(country || existingOrg.country)
            .trim()
            .toUpperCase()
            .slice(0, 10),
          city: city ? String(city).trim() : null,
          industry: industry ? String(industry).trim() : null,
          registrationNumber: registrationNumber
            ? String(registrationNumber).trim()
            : null,
          taxId: taxId ? String(taxId).trim() : null,
          agencyLicenseNo: agencyLicenseNo
            ? String(agencyLicenseNo).trim()
            : null,
          preferredCurrency: normalizeCurrency(
            preferredCurrency || existingOrg.preferredCurrency
          ),
          subscriptionPlan: plan,
        },
      });

      await recordAuditLog({
        actorId: user.id,
        action: "ORGANIZATION_UPDATED",
        targetType: "Organization",
        targetId: updated.id,
        ipAddress: getClientIp(req),
      });

      return NextResponse.json({ organization: updated });
    }

    const created = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: String(name).trim(),
          country: String(country || user.country || "ET")
            .trim()
            .toUpperCase()
            .slice(0, 10),
          city: city ? String(city).trim() : user.city,
          industry: industry ? String(industry).trim() : null,
          registrationNumber: registrationNumber
            ? String(registrationNumber).trim()
            : null,
          taxId: taxId ? String(taxId).trim() : null,
          agencyLicenseNo: agencyLicenseNo
            ? String(agencyLicenseNo).trim()
            : null,
          preferredCurrency: normalizeCurrency(
            preferredCurrency || user.preferredCurrency
          ),
          subscriptionPlan: plan,
          ownerId: user.id,
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: {
          organizationId: org.id,
          role: user.role === "ADMIN" ? "ADMIN" : "COMPANY",
        },
      });

      return org;
    });

    await recordAuditLog({
      actorId: user.id,
      action: "ORGANIZATION_CREATED",
      targetType: "Organization",
      targetId: created.id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ organization: created }, { status: 201 });
  } catch (error) {
    console.error("POST company error:", error);
    return NextResponse.json(
      { error: "Failed to save company profile." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !user.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const org = await prisma.organization.findUnique({
      where: { id: user.organizationId },
    });
    if (!org || org.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Only the organization owner can manage team members." },
        { status: 403 }
      );
    }

    const { memberIdentifier } = await req.json();
    const raw = String(memberIdentifier || "").trim();
    if (!raw) {
      return NextResponse.json(
        { error: "Enter a member email or phone number." },
        { status: 400 }
      );
    }

    const targetUser = raw.includes("@")
      ? await prisma.user.findUnique({ where: { email: raw.toLowerCase() } })
      : await prisma.user.findFirst({
          where: { phone: normalizePhone("+251", raw) },
        });

    if (!targetUser || targetUser.deletedAt) {
      return NextResponse.json(
        { error: "No active AmanWork user found with that contact." },
        { status: 404 }
      );
    }

    if (targetUser.organizationId && targetUser.organizationId !== org.id) {
      return NextResponse.json(
        { error: "This user already belongs to another organization." },
        { status: 409 }
      );
    }

    await prisma.user.update({
      where: { id: targetUser.id },
      data: { organizationId: org.id, role: "COMPANY" },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "ORGANIZATION_MEMBER_ADDED",
      targetType: "Organization",
      targetId: org.id,
      metadata: { memberId: targetUser.id },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH company member error:", error);
    return NextResponse.json(
      { error: "Failed to add team member." },
      { status: 500 }
    );
  }
}
