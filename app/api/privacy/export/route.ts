import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await prisma.user.findUnique({
    where: { id: user.id },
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
      consentGiven: true,
      consentAt: true,
      createdAt: true,
      organization: {
        select: {
          id: true,
          name: true,
          country: true,
          city: true,
          registrationNumber: true,
          verificationStatus: true,
          subscriptionPlan: true,
        },
      },
      workerProfile: true,
      verificationDocs: {
        select: {
          id: true,
          docType: true,
          docNumber: true,
          guarantorName: true,
          guarantorPhone: true,
          status: true,
          createdAt: true,
        },
      },
      jobListings: true,
      jobApplications: true,
      employerContracts: {
        include: { escrow: true },
      },
      workerContracts: {
        include: { escrow: true },
      },
      givenReviews: true,
      receivedReviews: true,
      notifications: true,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "PRIVACY_DATA_EXPORTED",
    targetType: "User",
    targetId: user.id,
    ipAddress: getClientIp(req),
  });

  return new NextResponse(
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        legalBasis:
          "Ethiopian Personal Data Protection Proclamation No. 1321/2024 & GDPR Art. 20 Data Portability",
        accountData: data,
      },
      null,
      2
    ),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="amanwork-personal-data-${user.id.slice(-6)}.json"`,
      },
    }
  );
}
