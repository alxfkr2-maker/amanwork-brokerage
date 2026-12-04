"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Clock,
  FileSpreadsheet,
  Loader2,
  Plus,
  Users,
  XCircle,
} from "lucide-react";
import { COUNTRIES } from "@/lib/phone";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";

interface OrgMember {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  role: string;
  isVerified: boolean;
}

interface OrgJob {
  id: string;
  title: string;
  location: string;
  workersNeeded: number;
  wageAmount: number;
  currency: string;
  moderationStatus: string;
  _count: { applications: number; contracts: number };
}

interface OrgContract {
  id: string;
  agreedWage: number;
  commissionAmount: number;
  totalEscrowAmount: number;
  currency: string;
  status: string;
  worker: { fullName: string };
  escrow: { status: string; paymentRef: string | null } | null;
}

interface Organization {
  id: string;
  name: string;
  country: string;
  city: string | null;
  industry: string | null;
  registrationNumber: string | null;
  taxId: string | null;
  agencyLicenseNo: string | null;
  preferredCurrency: string;
  subscriptionPlan: string;
  verificationStatus: "PENDING" | "APPROVED" | "REJECTED";
  adminNote: string | null;
  members: OrgMember[];
  jobs: OrgJob[];
  contracts: OrgContract[];
}

export default function CompanyPage() {
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [name, setName] = useState("");
  const [country, setCountry] = useState("ET");
  const [city, setCity] = useState("");
  const [industry, setIndustry] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [taxId, setTaxId] = useState("");
  const [agencyLicenseNo, setAgencyLicenseNo] = useState("");
  const [preferredCurrency, setPreferredCurrency] = useState("ETB");
  const [subscriptionPlan, setSubscriptionPlan] = useState("FREE");
  const [memberIdentifier, setMemberIdentifier] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadOrg() {
      const res = await fetch("/api/company");
      if (!cancelled && res.ok) {
        const data = await res.json();
        const o = data.organization as Organization | null;
        setOrg(o);
        if (o) {
          setName(o.name);
          setCountry(o.country);
          setCity(o.city || "");
          setIndustry(o.industry || "");
          setRegistrationNumber(o.registrationNumber || "");
          setTaxId(o.taxId || "");
          setAgencyLicenseNo(o.agencyLicenseNo || "");
          setPreferredCurrency(o.preferredCurrency);
          setSubscriptionPlan(o.subscriptionPlan);
        }
      }
      if (!cancelled) setLoading(false);
    }
    loadOrg();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function handleSaveCompany(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setSaving(true);
    try {
      const res = await fetch("/api/company", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          country,
          city,
          industry,
          registrationNumber,
          taxId,
          agencyLicenseNo,
          preferredCurrency,
          subscriptionPlan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Could not save organization.");
      } else {
        setMsg("Company profile saved! Isolated workspace is active.");
        setRefreshKey((k) => k + 1);
      }
    } catch {
      setErr("Network error.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    const res = await fetch("/api/company", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberIdentifier }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not add member.");
      return;
    }
    setMsg("Team member added to your organization.");
    setMemberIdentifier("");
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          {org && (
            <a
              href="/api/reports/export"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Company Contracts CSV
            </a>
          )}
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Enterprise Company & Agency Portal
              </h1>
              <p className="text-sm text-slate-500">
                Organization-isolated recruitment, license verification & team management
              </p>
            </div>
          </div>

          {org && (
            <div>
              {org.verificationStatus === "APPROVED" && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
                  <BadgeCheck className="h-4 w-4" /> Verified Organization
                </span>
              )}
              {org.verificationStatus === "PENDING" && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-800">
                  <Clock className="h-4 w-4" /> License Review Pending
                </span>
              )}
              {org.verificationStatus === "REJECTED" && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3.5 py-1.5 text-xs font-bold text-red-800">
                  <XCircle className="h-4 w-4" /> Verification Rejected
                </span>
              )}
            </div>
          )}
        </div>

        {err && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {err}
          </div>
        )}
        {msg && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {msg}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading company workspace...</p>
        ) : (
          <div className="space-y-6">
            {/* Organization Profile Form */}
            <form
              onSubmit={handleSaveCompany}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="mb-4 text-lg font-bold text-slate-900">
                {org
                  ? "Organization Details & Compliance"
                  : "Create Your Company Workspace"}
              </h2>
              {org?.adminNote && (
                <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Admin Note: {org.adminNote}
                </p>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Company / Recruitment Agency Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Horizon Agro PLC / EthioWork Agency"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Industry / Sector
                  </label>
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="e.g., Commercial Farming, Construction, Recruitment"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Country
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Addis Ababa / Dubai"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Business Registration Number
                  </label>
                  <input
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="Commercial Reg No."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    TIN / Tax ID
                  </label>
                  <input
                    type="text"
                    value={taxId}
                    onChange={(e) => setTaxId(e.target.value)}
                    placeholder="Tax Identification Number"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Private Employment Agency License (if applicable)
                  </label>
                  <input
                    type="text"
                    value={agencyLicenseNo}
                    onChange={(e) => setAgencyLicenseNo(e.target.value)}
                    placeholder="Labour Proclamation No. 1156/2019 License"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Default Currency
                    </label>
                    <select
                      value={preferredCurrency}
                      onChange={(e) => setPreferredCurrency(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {SUPPORTED_CURRENCIES.map((cur) => (
                        <option key={cur.code} value={cur.code}>
                          {cur.code}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      SaaS Plan
                    </label>
                    <select
                      value={subscriptionPlan}
                      onChange={(e) => setSubscriptionPlan(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="FREE">Free (Pay-Per-Hire)</option>
                      <option value="STARTER">Starter SaaS</option>
                      <option value="ENTERPRISE">Enterprise SaaS</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {org ? "Update Organization Profile" : "Activate Company Workspace"}
              </button>
            </form>

            {org && (
              <>
                {/* Team Members */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
                    <Users className="h-5 w-5 text-emerald-600" />
                    Company Team Seats ({org.members.length})
                  </h2>
                  <div className="mb-4 space-y-2">
                    {org.members.map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-wrap items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900">
                            {m.fullName}
                          </span>{" "}
                          <span className="text-slate-500">
                            ({m.email || m.phone})
                          </span>
                        </div>
                        <span className="rounded bg-white px-2 py-0.5 font-semibold text-slate-700">
                          {m.role}
                        </span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddMember} className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Add existing user by email or phone..."
                      value={memberIdentifier}
                      onChange={(e) => setMemberIdentifier(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Team Member
                    </button>
                  </form>
                </div>

                {/* Isolated Jobs & Contracts Summary */}
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-base font-bold text-slate-900">
                        Company Job Postings ({org.jobs.length})
                      </h2>
                      <Link
                        href="/jobs?tab=post"
                        className="text-xs font-bold text-emerald-700 hover:underline"
                      >
                        + Post Bulk Job
                      </Link>
                    </div>
                    {org.jobs.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No company jobs posted yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {org.jobs.map((j) => (
                          <div
                            key={j.id}
                            className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                          >
                            <p className="font-bold text-slate-900">{j.title}</p>
                            <p className="text-slate-600">
                              {j.workersNeeded} workers •{" "}
                              {j.wageAmount.toLocaleString()} {j.currency} •{" "}
                              {j._count.applications} applicants •{" "}
                              {j.moderationStatus}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-base font-bold text-slate-900">
                        Company Contracts ({org.contracts.length})
                      </h2>
                      <Link
                        href="/jobs?tab=contracts"
                        className="text-xs font-bold text-emerald-700 hover:underline"
                      >
                        Manage All
                      </Link>
                    </div>
                    {org.contracts.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No company contracts yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {org.contracts.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                          >
                            <p className="font-bold text-slate-900">
                              Worker: {c.worker.fullName}
                            </p>
                            <p className="text-slate-600">
                              {c.totalEscrowAmount.toLocaleString()}{" "}
                              {c.currency} • {c.status}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
