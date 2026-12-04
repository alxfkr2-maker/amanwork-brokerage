import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

function escapeCsv(val: unknown): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET(req: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Strict multi-tenant isolation: ADMIN sees all; COMPANY sees only their organizationId; others see only their own contracts
  const whereClause =
    user.role === "ADMIN"
      ? {}
      : user.organizationId
      ? { organizationId: user.organizationId }
      : { OR: [{ employerId: user.id }, { workerId: user.id }] };

  const contracts = await prisma.contract.findMany({
    where: whereClause,
    include: {
      employer: { select: { fullName: true } },
      worker: { select: { fullName: true } },
      organization: { select: { name: true } },
      escrow: { select: { provider: true, paymentRef: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const headers = [
    "Contract ID",
    "Date",
    "Organization",
    "Employer",
    "Worker",
    "Currency",
    "Agreed Wage",
    "10% Employer Fee",
    "Total Escrow",
    "Contract Status",
    "Payment Provider",
    "Payment Ref",
    "Escrow Status",
  ];

  const rows = contracts.map((c) => [
    escapeCsv(c.id),
    escapeCsv(c.createdAt.toISOString()),
    escapeCsv(c.organization?.name || "Individual"),
    escapeCsv(c.employer.fullName),
    escapeCsv(c.worker.fullName),
    escapeCsv(c.currency),
    escapeCsv(c.agreedWage),
    escapeCsv(c.commissionAmount),
    escapeCsv(c.totalEscrowAmount),
    escapeCsv(c.status),
    escapeCsv(c.escrow?.provider || "-"),
    escapeCsv(c.escrow?.paymentRef || "-"),
    escapeCsv(c.escrow?.status || "-"),
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

  await recordAuditLog({
    actorId: user.id,
    action: "REPORT_CSV_EXPORTED",
    targetType: "Contract",
    metadata: { rowCount: contracts.length },
    ipAddress: getClientIp(req),
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="amanwork-contracts-report.csv"`,
    },
  });
}
