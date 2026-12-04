"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Building2,
  Check,
  FileSpreadsheet,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";

interface AdminDoc {
  id: string;
  docType: string;
  docNumber: string;
  docImageUrl: string;
  guarantorName: string | null;
  guarantorPhone: string | null;
  guarantorVerified: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminNote: string | null;
  user: {
    id: string;
    fullName: string;
    phone: string;
    role: string;
    city: string | null;
    country: string;
    isVerified: boolean;
  };
}

interface AdminJob {
  id: string;
  title: string;
  description: string;
  category: string;
  country: string;
  location: string;
  workersNeeded: number;
  wageAmount: number;
  wageUnit: string;
  currency: string;
  moderationStatus: "PENDING" | "APPROVED" | "REJECTED";
  employer: {
    fullName: string;
    phone: string;
    role: string;
    isVerified: boolean;
  };
  organization?: { name: string } | null;
}

interface AdminPayment {
  id: string;
  currency: string;
  totalEscrowAmount: number;
  commissionAmount: number;
  employer: { fullName: string; phone: string };
  worker: { fullName: string; phone: string };
  escrow: { paymentRef: string | null } | null;
}

interface AdminDispute {
  id: string;
  reason: string;
  evidence: string | null;
  status: string;
  resolutionNote: string | null;
  openedBy: { fullName: string; role: string };
  contract: {
    id: string;
    agreedWage: number;
    totalEscrowAmount: number;
    currency: string;
    employer: { fullName: string; phone: string };
    worker: { fullName: string; phone: string };
  };
}

interface AdminCompany {
  id: string;
  name: string;
  country: string;
  city: string | null;
  industry: string | null;
  registrationNumber: string | null;
  taxId: string | null;
  agencyLicenseNo: string | null;
  subscriptionPlan: string;
  verificationStatus: "PENDING" | "APPROVED" | "REJECTED";
  owner: { fullName: string; phone: string; email: string | null };
  _count: { members: number; jobs: number; contracts: number };
}

interface AuditItem {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  ipAddress: string | null;
  createdAt: string;
  actor: { fullName: string; role: string } | null;
}

interface AdminStats {
  totalUsers: number;
  verifiedUsers: number;
  totalOrganizations: number;
  openDisputes: number;
  pendingVerifications: number;
  pendingJobs: number;
  activeEscrowTotal: number;
  totalRevenueEarned: number;
}

export default function AdminPage() {
  const [docs, setDocs] = useState<AdminDoc[]>([]);
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [disputes, setDisputes] = useState<AdminDispute[]>([]);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditItem[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchAdminData() {
      const [
        docRes,
        jobRes,
        payRes,
        statsRes,
        disputeRes,
        companyRes,
        auditRes,
      ] = await Promise.all([
        fetch("/api/admin/verifications"),
        fetch("/api/admin/jobs"),
        fetch("/api/admin/payments"),
        fetch("/api/admin/stats"),
        fetch("/api/disputes"),
        fetch("/api/admin/companies"),
        fetch("/api/admin/audit"),
      ]);
      if (cancelled) return;

      if (docRes.status === 403 || jobRes.status === 403) {
        setError("Access Denied: Only ADMIN accounts can view this page.");
        setLoading(false);
        return;
      }
      if (docRes.ok) setDocs((await docRes.json()).docs || []);
      if (jobRes.ok) setJobs((await jobRes.json()).jobs || []);
      if (payRes.ok) setPayments((await payRes.json()).payments || []);
      if (statsRes.ok) setStats(await statsRes.json());
      if (disputeRes.ok) setDisputes((await disputeRes.json()).disputes || []);
      if (companyRes.ok)
        setCompanies((await companyRes.json()).companies || []);
      if (auditRes.ok) setAuditLogs((await auditRes.json()).logs || []);
      setLoading(false);
    }

    fetchAdminData();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function handleDocDecision(
    docId: string,
    status: "APPROVED" | "REJECTED"
  ) {
    const res = await fetch("/api/admin/verifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        docId,
        status,
        adminNote: notes[docId] || "",
      }),
    });
    if (res.ok) setRefreshKey((k) => k + 1);
  }

  async function handleJobDecision(
    jobId: string,
    status: "APPROVED" | "REJECTED"
  ) {
    const res = await fetch("/api/admin/jobs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, status }),
    });
    if (res.ok) setRefreshKey((k) => k + 1);
  }

  async function handlePaymentDecision(
    contractId: string,
    decision: "CONFIRM" | "REJECT"
  ) {
    const res = await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contractId, decision }),
    });
    if (res.ok) setRefreshKey((k) => k + 1);
  }

  async function handleDisputeResolve(
    disputeId: string,
    resolution: "RESOLVED_RELEASE" | "RESOLVED_REFUND"
  ) {
    const res = await fetch("/api/disputes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        disputeId,
        resolution,
        resolutionNote: disputeNotes[disputeId] || "",
      }),
    });
    if (res.ok) setRefreshKey((k) => k + 1);
  }

  async function handleCompanyDecision(
    organizationId: string,
    status: "APPROVED" | "REJECTED"
  ) {
    const res = await fetch("/api/admin/companies", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationId, status }),
    });
    if (res.ok) setRefreshKey((k) => k + 1);
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <a
            href="/api/reports/export"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Platform Ledger CSV
          </a>
        </div>

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Enterprise Admin & Governance Panel
            </h1>
            <p className="text-sm text-slate-500">
              Disputes, company licensing, ID verifications, job moderation, payments & audit trail
            </p>
          </div>
        </div>

        {loading && <p className="text-sm text-slate-500">Loading...</p>}

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="h-5 w-5" />
              {error}
            </div>
          </div>
        )}

        {!loading && !error && (
          <>
            {stats && (
              <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <Users className="mb-1.5 h-5 w-5 text-blue-600" />
                  <p className="text-xs text-slate-500">Active Users</p>
                  <p className="text-xl font-extrabold text-slate-900">
                    {stats.totalUsers}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <BadgeCheck className="mb-1.5 h-5 w-5 text-emerald-600" />
                  <p className="text-xs text-slate-500">Verified</p>
                  <p className="text-xl font-extrabold text-emerald-700">
                    {stats.verifiedUsers}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <Building2 className="mb-1.5 h-5 w-5 text-indigo-600" />
                  <p className="text-xs text-slate-500">Companies</p>
                  <p className="text-xl font-extrabold text-slate-900">
                    {stats.totalOrganizations}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <AlertTriangle className="mb-1.5 h-5 w-5 text-red-600" />
                  <p className="text-xs text-slate-500">Open Disputes</p>
                  <p className="text-xl font-extrabold text-red-600">
                    {stats.openDisputes}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <Wallet className="mb-1.5 h-5 w-5 text-amber-600" />
                  <p className="text-xs text-slate-500">Active Escrow</p>
                  <p className="text-xl font-extrabold text-slate-900">
                    {stats.activeEscrowTotal.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-950 p-4 text-white shadow-sm">
                  <TrendingUp className="mb-1.5 h-5 w-5 text-emerald-400" />
                  <p className="text-xs text-emerald-200">10% Revenue</p>
                  <p className="text-xl font-extrabold text-emerald-400">
                    {stats.totalRevenueEarned.toLocaleString()}
                  </p>
                </div>
              </div>
            )}

            {/* 1. Disputes */}
            <h2 className="mb-3 mt-6 flex items-center gap-2 text-lg font-bold text-slate-900">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              1. Contract Disputes ({disputes.length})
            </h2>
            {disputes.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
                No disputes filed.
              </div>
            ) : (
              <div className="space-y-3">
                {disputes.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">
                          {d.status}
                        </span>
                        <p className="mt-2 text-sm font-bold text-slate-900">
                          {d.reason}
                        </p>
                        {d.evidence && (
                          <p className="mt-1 text-xs text-slate-600">
                            Evidence: {d.evidence}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-slate-500">
                          Opened by: {d.openedBy.fullName} ({d.openedBy.role}) •
                          Escrow:{" "}
                          {d.contract.totalEscrowAmount.toLocaleString()}{" "}
                          {d.contract.currency} • Employer:{" "}
                          {d.contract.employer.fullName} ↔ Worker:{" "}
                          {d.contract.worker.fullName}
                        </p>
                      </div>

                      {["OPEN", "UNDER_REVIEW"].includes(d.status) && (
                        <div className="flex w-full flex-col gap-2 sm:w-72">
                          <input
                            type="text"
                            placeholder="Resolution note..."
                            value={disputeNotes[d.id] || ""}
                            onChange={(e) =>
                              setDisputeNotes({
                                ...disputeNotes,
                                [d.id]: e.target.value,
                              })
                            }
                            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() =>
                                handleDisputeResolve(d.id, "RESOLVED_RELEASE")
                              }
                              className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              Release to Worker
                            </button>
                            <button
                              onClick={() =>
                                handleDisputeResolve(d.id, "RESOLVED_REFUND")
                              }
                              className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700"
                            >
                              Refund Employer
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 2. Company Verifications */}
            <h2 className="mb-3 mt-8 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Building2 className="h-5 w-5 text-indigo-600" />
              2. Company & Employment Agency Licenses ({companies.length})
            </h2>
            {companies.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
                No company workspaces registered yet.
              </div>
            ) : (
              <div className="space-y-3">
                {companies.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900">{c.name}</h3>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                          {c.verificationStatus}
                        </span>
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                          {c.subscriptionPlan}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Owner: {c.owner.fullName} ({c.owner.phone}) •{" "}
                        {c.country} {c.city || ""} • Reg:{" "}
                        {c.registrationNumber || "-"} • Tax: {c.taxId || "-"} •
                        Agency License: {c.agencyLicenseNo || "-"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleCompanyDecision(c.id, "APPROVED")}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Verify Company
                      </button>
                      <button
                        onClick={() => handleCompanyDecision(c.id, "REJECTED")}
                        className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 3. Pending Manual Payments */}
            <h2 className="mb-3 mt-8 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Smartphone className="h-5 w-5 text-blue-600" />
              3. Pending Telebirr / Bank Payments ({payments.length})
            </h2>
            {payments.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
                No manual payment proofs waiting for confirmation.
              </div>
            ) : (
              <div className="space-y-3">
                {payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Amount: {p.totalEscrowAmount.toLocaleString()}{" "}
                        {p.currency} (10% Fee:{" "}
                        {p.commissionAmount.toLocaleString()} {p.currency})
                      </p>
                      <p className="text-xs text-slate-600">
                        Employer: {p.employer.fullName} ({p.employer.phone}) →
                        Worker: {p.worker.fullName}
                      </p>
                      <p className="mt-1 text-xs font-bold text-blue-700">
                        Reference: {p.escrow?.paymentRef}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handlePaymentDecision(p.id, "CONFIRM")}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Confirm Received
                      </button>
                      <button
                        onClick={() => handlePaymentDecision(p.id, "REJECT")}
                        className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                      >
                        Reject Ref
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 4. ID Verifications */}
            <h2 className="mb-3 mt-8 text-lg font-bold text-slate-900">
              4. Identity & Guarantor Verifications ({docs.length})
            </h2>
            {docs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
                No verification requests yet.
              </div>
            ) : (
              <div className="space-y-4">
                {docs.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap justify-between gap-6">
                      <div className="flex flex-wrap gap-5">
                        <img
                          src={doc.docImageUrl}
                          alt={doc.docType}
                          className="h-28 w-40 rounded-xl border object-cover"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-900">
                              {doc.user.fullName}
                            </h3>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                              {doc.user.role}
                            </span>
                            {doc.user.isVerified && (
                              <BadgeCheck className="h-5 w-5 text-emerald-600" />
                            )}
                          </div>
                          <p className="mt-1 text-sm text-slate-600">
                            Phone: {doc.user.phone} • {doc.user.country}
                          </p>
                          <p className="mt-1 text-sm font-medium text-slate-800">
                            {doc.docType.replace("_", " ")} — {doc.docNumber}
                          </p>
                          {doc.guarantorName && (
                            <p className="text-xs text-slate-600">
                              Guarantor: {doc.guarantorName} (
                              {doc.guarantorPhone})
                            </p>
                          )}
                          <p className="mt-1 text-xs font-bold">
                            Status: {doc.status}
                          </p>
                        </div>
                      </div>

                      <div className="flex w-full flex-col justify-between gap-3 sm:w-64">
                        <input
                          type="text"
                          placeholder="Admin note (optional)..."
                          value={notes[doc.id] || ""}
                          onChange={(e) =>
                            setNotes({ ...notes, [doc.id]: e.target.value })
                          }
                          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleDocDecision(doc.id, "APPROVED")}
                            className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-4 w-4" /> Approve
                          </button>
                          <button
                            onClick={() => handleDocDecision(doc.id, "REJECTED")}
                            className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700"
                          >
                            <X className="h-4 w-4" /> Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 5. Job Moderation */}
            <h2 className="mb-3 mt-8 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Briefcase className="h-5 w-5 text-emerald-600" />
              5. Job Listing Moderation ({jobs.length})
            </h2>
            {jobs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
                No job listings submitted yet.
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <h3 className="font-bold text-slate-900">{job.title}</h3>
                      <p className="text-xs text-slate-600">{job.description}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Employer: {job.employer.fullName}
                        {job.organization ? ` (${job.organization.name})` : ""}{" "}
                        • {job.country} • {job.location} • {job.workersNeeded}{" "}
                        worker(s) • {job.wageAmount.toLocaleString()}{" "}
                        {job.currency} / {job.wageUnit}
                      </p>
                      <p className="mt-1 text-xs font-bold">
                        Moderation: {job.moderationStatus}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleJobDecision(job.id, "APPROVED")}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Approve Job
                      </button>
                      <button
                        onClick={() => handleJobDecision(job.id, "REJECTED")}
                        className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                      >
                        Reject Fake
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 6. Security & Compliance Audit Log */}
            <h2 className="mb-3 mt-8 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Activity className="h-5 w-5 text-slate-700" />
              6. Security & Compliance Audit Log (Latest {auditLogs.length})
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Timestamp</th>
                    <th className="px-4 py-2.5">Action</th>
                    <th className="px-4 py-2.5">Actor</th>
                    <th className="px-4 py-2.5">Target</th>
                    <th className="px-4 py-2.5">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-2 text-slate-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2 font-bold text-slate-900">
                        {log.action}
                      </td>
                      <td className="px-4 py-2 text-slate-700">
                        {log.actor
                          ? `${log.actor.fullName} (${log.actor.role})`
                          : "System / Webhook"}
                      </td>
                      <td className="px-4 py-2 text-slate-500">
                        {log.targetType}
                        {log.targetId ? ` (${log.targetId.slice(-6)})` : ""}
                      </td>
                      <td className="px-4 py-2 text-slate-400">
                        {log.ipAddress || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
