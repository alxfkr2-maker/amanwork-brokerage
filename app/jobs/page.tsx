"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Lock,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Smartphone,
  Star,
  Users,
} from "lucide-react";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";
import { COUNTRIES } from "@/lib/phone";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";

interface JobItem {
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
    id: string;
    fullName: string;
    role: string;
    isVerified: boolean;
  };
  organization?: {
    id: string;
    name: string;
    verificationStatus: string;
  } | null;
  applications?: { id: string; status: string }[];
  _count?: { applications: number };
}

interface ApplicationItem {
  id: string;
  jobId: string;
  workerId: string;
  coverNote: string | null;
  proposedWage: number | null;
  status: string;
  employerNote: string | null;
  job: {
    id: string;
    title: string;
    employerId: string;
    wageAmount: number;
    wageUnit: string;
    currency: string;
    workersNeeded: number;
  };
  worker: {
    id: string;
    fullName: string;
    phone: string;
    city: string | null;
    country: string;
    isVerified: boolean;
    avgRating: number | null;
    reviewCount: number;
    workerProfile: {
      category: string;
      skills: string;
      experienceYears: number;
    } | null;
  };
}

interface DisputeItem {
  id: string;
  reason: string;
  status: string;
  resolutionNote: string | null;
  createdAt: string;
}

interface ContractItem {
  id: string;
  employerId: string;
  workerId: string;
  currency: string;
  agreedWage: number;
  commissionAmount: number;
  totalEscrowAmount: number;
  scopeOfWork: string | null;
  status: string;
  employerAcceptedAt: string | null;
  workerAcceptedAt: string | null;
  lockedAt: string | null;
  employer: { id: string; fullName: string; phone: string };
  worker: { id: string; fullName: string; phone: string };
  organization?: { id: string; name: string } | null;
  job: { title: string; workersNeeded: number } | null;
  escrow: {
    amountHeld: number;
    commissionFee: number;
    provider: string;
    paymentRef: string | null;
    status: string;
  } | null;
  disputes: DisputeItem[];
  reviews: { reviewerId: string; rating: number; comment: string | null }[];
}

const TELEBIRR_NUMBER = process.env.NEXT_PUBLIC_TELEBIRR_NUMBER || "";
const ANBESSA_ACCOUNT = process.env.NEXT_PUBLIC_ANBESSA_ACCOUNT || "";
const ACCOUNT_NAME =
  process.env.NEXT_PUBLIC_ACCOUNT_NAME || "AmanWork Brokerage";

function JobsWorkspace() {
  const { t } = useLang();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "post"
      ? "post"
      : searchParams.get("tab") === "contracts"
      ? "contracts"
      : searchParams.get("tab") === "applications"
      ? "applications"
      : "jobs";
  const hireWorkerId = searchParams.get("hireWorkerId");
  const initialWage = searchParams.get("wage") || "3000";
  const initialCurrency = searchParams.get("currency") || "ETB";
  const verifyTx = searchParams.get("verifyTx");

  const [tab, setTab] = useState<
    "jobs" | "applications" | "contracts" | "post"
  >(hireWorkerId ? "contracts" : initialTab);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Direct hire state
  const [directWage, setDirectWage] = useState(initialWage);
  const [directCurrency, setDirectCurrency] = useState(initialCurrency);
  const [directScope, setDirectScope] = useState("");

  // Job posting state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("DOMESTIC");
  const [country, setCountry] = useState("ET");
  const [location, setLocation] = useState("");
  const [workersNeeded, setWorkersNeeded] = useState("1");
  const [wageAmount, setWageAmount] = useState("3500");
  const [wageUnit, setWageUnit] = useState("MONTHLY");
  const [currency, setCurrency] = useState("ETB");

  // Application form per job
  const [applyOpen, setApplyOpen] = useState<Record<string, boolean>>({});
  const [applyNote, setApplyNote] = useState<Record<string, string>>({});
  const [applyWage, setApplyWage] = useState<Record<string, string>>({});

  // Manual Telebirr / Anbessa Bank state per contract
  const [manualOpen, setManualOpen] = useState<Record<string, boolean>>({});
  const [manualMethod, setManualMethod] = useState<Record<string, string>>({});
  const [manualRef, setManualRef] = useState<Record<string, string>>({});

  // Dispute form per contract
  const [disputeOpen, setDisputeOpen] = useState<Record<string, boolean>>({});
  const [disputeReason, setDisputeReason] = useState<Record<string, string>>(
    {}
  );
  const [disputeEvidence, setDisputeEvidence] = useState<
    Record<string, string>
  >({});

  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      if (verifyTx) {
        const vRes = await fetch(
          `/api/payments/chapa/verify?tx_ref=${encodeURIComponent(verifyTx)}`
        );
        if (!cancelled && vRes.ok) {
          setMsg(
            "Chapa payment verified! Funds are now confirmed in protected Escrow."
          );
        }
      }

      const [jobsRes, appsRes, contractsRes] = await Promise.all([
        fetch("/api/jobs"),
        fetch("/api/applications"),
        fetch("/api/contracts"),
      ]);

      if (!cancelled && jobsRes.ok) {
        const jData = await jobsRes.json();
        setJobs(jData.jobs || []);
      }
      if (!cancelled && appsRes.ok) {
        const aData = await appsRes.json();
        setApplications(aData.applications || []);
      }
      if (!cancelled && contractsRes.ok) {
        const cData = await contractsRes.json();
        setContracts(cData.contracts || []);
        setCurrentUserId(cData.currentUserId || "");
      }
    }

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [refreshKey, verifyTx]);

  async function handlePostJob(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");

    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        category,
        country,
        location,
        workersNeeded: Number(workersNeeded),
        wageAmount: Number(wageAmount),
        wageUnit,
        currency,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not post job.");
      return;
    }

    setMsg(
      "Job submitted! It is PENDING Admin moderation to prevent fake listings."
    );
    setTitle("");
    setDescription("");
    setLocation("");
    setTab("jobs");
    setRefreshKey((k) => k + 1);
  }

  async function handleApply(job: JobItem) {
    setErr("");
    setMsg("");
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId: job.id,
        coverNote: applyNote[job.id] || "",
        proposedWage: Number(applyWage[job.id] || job.wageAmount),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to apply.");
      return;
    }
    setMsg("Application submitted! The employer can now shortlist and send you a contract offer.");
    setApplyOpen({ ...applyOpen, [job.id]: false });
    setRefreshKey((k) => k + 1);
  }

  async function handleUpdateApplication(
    applicationId: string,
    status: "SHORTLISTED" | "INTERVIEWING" | "REJECTED" | "WITHDRAWN"
  ) {
    setErr("");
    setMsg("");
    const res = await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ applicationId, status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to update application.");
      return;
    }
    setMsg(`Application marked as ${status}.`);
    setRefreshKey((k) => k + 1);
  }

  async function handleCreateContract(payload: {
    workerId: string;
    jobId?: string;
    applicationId?: string;
    agreedWage: number;
    currency: string;
    scopeOfWork?: string;
  }) {
    setErr("");
    setMsg("");
    const res = await fetch("/api/contracts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to create contract.");
      return;
    }
    setMsg(
      "Digital contract offer sent! Once the worker accepts terms, proceed to fund Escrow."
    );
    setTab("contracts");
    setRefreshKey((k) => k + 1);
  }

  async function handleChapaPay(contractId: string) {
    setErr("");
    setMsg("");

    const res = await fetch("/api/payments/chapa/initialize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contractId }),
    });

    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not start payment.");
      return;
    }

    if (data.mode === "live" && data.checkoutUrl) {
      window.location.assign(data.checkoutUrl);
      return;
    }

    await handleContractAction(contractId, "PAY_ESCROW");
  }

  async function handleManualSubmit(contractId: string) {
    setErr("");
    setMsg("");
    const method = manualMethod[contractId] || "TELEBIRR";
    const paymentRef = manualRef[contractId] || "";

    const res = await fetch("/api/contracts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contractId,
        action: "SUBMIT_MANUAL_PAYMENT",
        method,
        paymentRef,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to submit payment reference.");
      return;
    }

    setMsg(
      "Payment reference submitted! Admin will verify your transfer shortly."
    );
    setManualOpen({ ...manualOpen, [contractId]: false });
    setRefreshKey((k) => k + 1);
  }

  async function handleContractAction(
    contractId: string,
    action:
      | "ACCEPT_CONTRACT"
      | "DECLINE_CONTRACT"
      | "PAY_ESCROW"
      | "MARK_ACTIVE"
      | "RELEASE_ESCROW"
      | "REFUND_ESCROW"
  ) {
    setErr("");
    setMsg("");
    const res = await fetch("/api/contracts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contractId, action }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Action failed.");
      return;
    }
    if (action === "ACCEPT_CONTRACT")
      setMsg("Digital contract accepted & locked! Employer can now fund Escrow.");
    if (action === "DECLINE_CONTRACT") setMsg("Contract offer declined.");
    if (action === "PAY_ESCROW")
      setMsg("Escrow funded (Development Simulation Mode).");
    if (action === "MARK_ACTIVE")
      setMsg("Arrival confirmed! Contract is now ACTIVE.");
    if (action === "RELEASE_ESCROW")
      setMsg("Escrow funds released! Contract marked Completed.");
    if (action === "REFUND_ESCROW")
      setMsg("Contract cancelled before arrival and Escrow refunded.");
    setRefreshKey((k) => k + 1);
  }

  async function handleOpenDispute(contractId: string) {
    setErr("");
    setMsg("");
    const res = await fetch("/api/disputes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contractId,
        reason: disputeReason[contractId] || "",
        evidence: disputeEvidence[contractId] || "",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not open dispute.");
      return;
    }
    setMsg("Dispute submitted! Escrow is frozen pending administrator review.");
    setDisputeOpen({ ...disputeOpen, [contractId]: false });
    setRefreshKey((k) => k + 1);
  }

  async function handleReview(contractId: string) {
    setErr("");
    setMsg("");
    const rating = ratings[contractId] || 5;
    const comment = comments[contractId] || "";

    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contractId, rating, comment }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to submit review.");
      return;
    }
    setMsg("Thank you! Your verified review has been saved.");
    setRefreshKey((k) => k + 1);
  }

  const previewWage = Number(directWage) || 0;
  const previewCommission = Math.round(previewWage * 0.1);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-3 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.common.backDashboard}
          </Link>
          <LanguageSwitcher />
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
              <Briefcase className="h-7 w-7 text-emerald-600" />
              {t.jobs.title}
            </h1>
            <p className="text-sm text-slate-500">
              Moderated jobs, applicant selection, digital contracts, Escrow & disputes
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
            <button
              onClick={() => setTab("jobs")}
              className={`rounded-lg px-3 py-2 ${
                tab === "jobs"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t.jobs.openJobsTab} ({jobs.length})
            </button>
            <button
              onClick={() => setTab("applications")}
              className={`rounded-lg px-3 py-2 ${
                tab === "applications"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Applications ({applications.length})
            </button>
            <button
              onClick={() => setTab("contracts")}
              className={`rounded-lg px-3 py-2 ${
                tab === "contracts"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t.jobs.contractsTab} ({contracts.length})
            </button>
            <button
              onClick={() => setTab("post")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 ${
                tab === "post"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              {t.jobs.postJobTab}
            </button>
          </div>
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

        {hireWorkerId && (
          <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-bold text-emerald-950">
              <ShieldCheck className="h-5 w-5 text-emerald-700" />
              Send Direct Digital Contract Offer (10% Employer-Paid Fee)
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-emerald-900">
                  Currency
                </label>
                <select
                  value={directCurrency}
                  onChange={(e) => setDirectCurrency(e.target.value)}
                  className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-emerald-900">
                  Agreed Wage ({directCurrency})
                </label>
                <input
                  type="number"
                  min={1}
                  value={directWage}
                  onChange={(e) => setDirectWage(e.target.value)}
                  className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-emerald-900">
                  Scope of Work / Terms
                </label>
                <input
                  type="text"
                  placeholder="e.g., Monthly live-in housekeeping & cooking"
                  value={directScope}
                  onChange={(e) => setDirectScope(e.target.value)}
                  className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-emerald-900">
                Worker receives:{" "}
                <strong>
                  {previewWage.toLocaleString()} {directCurrency} (100%)
                </strong>{" "}
                • 10% Employer Fee:{" "}
                <strong>
                  {previewCommission.toLocaleString()} {directCurrency}
                </strong>{" "}
                • Total Escrow:{" "}
                <strong>
                  {(previewWage + previewCommission).toLocaleString()}{" "}
                  {directCurrency}
                </strong>
              </div>
              <button
                onClick={() =>
                  handleCreateContract({
                    workerId: hireWorkerId,
                    agreedWage: previewWage,
                    currency: directCurrency,
                    scopeOfWork: directScope,
                  })
                }
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                Send Digital Contract Offer
              </button>
            </div>
          </div>
        )}

        {tab === "jobs" && (
          <div className="space-y-4">
            {jobs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                No jobs posted yet.
              </div>
            ) : (
              jobs.map((job) => {
                const myApp = job.applications?.[0];
                const isMyJob = job.employer.id === currentUserId;

                return (
                  <div
                    key={job.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-bold text-slate-900">
                            {job.title}
                          </h2>
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                            {job.category.replace("_", " ")}
                          </span>
                          {job.organization && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                              <Building2 className="h-3 w-3" />
                              {job.organization.name}
                            </span>
                          )}
                          {job.moderationStatus === "PENDING" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                              <Clock className="h-3 w-3" /> {t.common.pending}
                            </span>
                          )}
                          {job.moderationStatus === "REJECTED" && (
                            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                              {t.common.rejected}
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-sm text-slate-600">
                          {job.description}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" /> {job.country} •{" "}
                            {job.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />{" "}
                            {t.jobs.workersNeededLabel}: {job.workersNeeded}
                          </span>
                          <span className="flex items-center gap-1 font-medium text-slate-700">
                            {job.employer.fullName}
                            {job.employer.isVerified && (
                              <BadgeCheck className="h-4 w-4 text-emerald-600" />
                            )}
                          </span>
                          {job._count && (
                            <span>{job._count.applications} applicants</span>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-lg font-extrabold text-slate-900">
                          {job.wageAmount.toLocaleString()} {job.currency}
                        </p>
                        <p className="text-xs text-slate-500">
                          {job.wageUnit === "DAILY"
                            ? t.common.perDay
                            : t.common.perMonth}
                        </p>

                        {job.moderationStatus === "APPROVED" &&
                          !isMyJob &&
                          (myApp ? (
                            <span className="mt-3 inline-block rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800">
                              Applied: {myApp.status}
                            </span>
                          ) : (
                            <button
                              onClick={() =>
                                setApplyOpen({
                                  ...applyOpen,
                                  [job.id]: !applyOpen[job.id],
                                })
                              }
                              className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              Apply Now
                            </button>
                          ))}
                      </div>
                    </div>

                    {applyOpen[job.id] && (
                      <div className="mt-4 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                        <input
                          type="text"
                          placeholder="Brief cover note / experience..."
                          value={applyNote[job.id] || ""}
                          onChange={(e) =>
                            setApplyNote({
                              ...applyNote,
                              [job.id]: e.target.value,
                            })
                          }
                          className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2"
                        />
                        <input
                          type="number"
                          placeholder={`Wage (${job.currency})`}
                          value={applyWage[job.id] || String(job.wageAmount)}
                          onChange={(e) =>
                            setApplyWage({
                              ...applyWage,
                              [job.id]: e.target.value,
                            })
                          }
                          className="w-32 rounded-lg border border-slate-300 bg-white px-3 py-2"
                        />
                        <button
                          onClick={() => handleApply(job)}
                          className="rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700"
                        >
                          Submit Application
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === "applications" && (
          <div className="space-y-4">
            {applications.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                No job applications yet.
              </div>
            ) : (
              applications.map((app) => {
                const isEmployerOwner = app.job.employerId === currentUserId;
                const isApplicant = app.workerId === currentUserId;

                return (
                  <div
                    key={app.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                          {app.status}
                        </span>
                        <h3 className="font-bold text-slate-900">
                          {app.job.title}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-slate-700">
                        Applicant: <strong>{app.worker.fullName}</strong>{" "}
                        {app.worker.isVerified && "✓ Verified"} •{" "}
                        {app.worker.phone}
                        {app.worker.avgRating &&
                          ` • ★ ${app.worker.avgRating} (${app.worker.reviewCount})`}
                      </p>
                      {app.worker.workerProfile && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          Skills: {app.worker.workerProfile.skills} •{" "}
                          {app.worker.workerProfile.experienceYears} yrs exp
                        </p>
                      )}
                      {app.coverNote && (
                        <p className="mt-1 text-xs italic text-slate-600">
                          &ldquo;{app.coverNote}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {isApplicant &&
                        ["APPLIED", "SHORTLISTED", "INTERVIEWING"].includes(
                          app.status
                        ) && (
                          <button
                            onClick={() =>
                              handleUpdateApplication(app.id, "WITHDRAWN")
                            }
                            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                          >
                            Withdraw
                          </button>
                        )}

                      {!isApplicant &&
                        app.status !== "ACCEPTED" &&
                        app.status !== "REJECTED" &&
                        app.status !== "WITHDRAWN" && (
                          <>
                            <button
                              onClick={() =>
                                handleUpdateApplication(app.id, "SHORTLISTED")
                              }
                              className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
                            >
                              Shortlist
                            </button>
                            <button
                              onClick={() =>
                                handleUpdateApplication(app.id, "INTERVIEWING")
                              }
                              className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                            >
                              Interview
                            </button>
                            <button
                              onClick={() =>
                                handleCreateContract({
                                  workerId: app.workerId,
                                  jobId: app.jobId,
                                  applicationId: app.id,
                                  agreedWage:
                                    app.proposedWage || app.job.wageAmount,
                                  currency: app.job.currency,
                                  scopeOfWork: `Hired for ${app.job.title}`,
                                })
                              }
                              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              Hire & Send Contract
                            </button>
                            {isEmployerOwner && (
                              <button
                                onClick={() =>
                                  handleUpdateApplication(app.id, "REJECTED")
                                }
                                className="rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                              >
                                Reject
                              </button>
                            )}
                          </>
                        )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === "contracts" && (
          <div className="space-y-4">
            {contracts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                No contracts yet.
              </div>
            ) : (
              contracts.map((c) => {
                const isEmployer = c.employerId === currentUserId;
                const isWorker = c.workerId === currentUserId;
                const alreadyReviewed = c.reviews.some(
                  (r) => r.reviewerId === currentUserId
                );

                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                            {c.status.replaceAll("_", " ")}
                          </span>
                          {c.lockedAt && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                              <FileCheck2 className="h-3 w-3" /> Digitally Signed & Locked
                            </span>
                          )}
                          {c.organization && (
                            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                              Org: {c.organization.name}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 text-lg font-bold text-slate-900">
                          {c.job ? c.job.title : "Direct Worker Hire"}
                        </h3>
                        <p className="text-sm text-slate-600">
                          <strong>{c.employer.fullName}</strong> (
                          {c.employer.phone}) {" • "}
                          <strong>{c.worker.fullName}</strong> ({c.worker.phone})
                        </p>
                        {c.scopeOfWork && (
                          <p className="mt-1 text-xs text-slate-500">
                            Scope: {c.scopeOfWork}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap gap-4 rounded-xl bg-slate-50 p-3 text-xs">
                          <span>
                            Worker Wage (100%):{" "}
                            <strong>
                              {c.agreedWage.toLocaleString()} {c.currency}
                            </strong>
                          </span>
                          <span className="text-emerald-700">
                            10% Employer Fee:{" "}
                            <strong>
                              {c.commissionAmount.toLocaleString()} {c.currency}
                            </strong>
                          </span>
                          <span>
                            Total Escrow:{" "}
                            <strong>
                              {c.totalEscrowAmount.toLocaleString()} {c.currency}
                            </strong>
                          </span>
                          {c.escrow?.paymentRef && (
                            <span className="text-slate-500">
                              Ref: {c.escrow.paymentRef} ({c.escrow.status})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        {isWorker && c.status === "PENDING_ACCEPTANCE" && (
                          <>
                            <button
                              onClick={() =>
                                handleContractAction(c.id, "ACCEPT_CONTRACT")
                              }
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Accept Digital Contract
                            </button>
                            <button
                              onClick={() =>
                                handleContractAction(c.id, "DECLINE_CONTRACT")
                              }
                              className="rounded-xl border border-red-200 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                            >
                              Decline Offer
                            </button>
                          </>
                        )}

                        {!isWorker && c.status === "PENDING_ACCEPTANCE" && (
                          <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
                            <Clock className="h-4 w-4" />
                            Awaiting Worker Digital Acceptance
                          </span>
                        )}

                        {isEmployer && c.status === "PENDING_PAYMENT" && (
                          <>
                            <button
                              onClick={() =>
                                setManualOpen({
                                  ...manualOpen,
                                  [c.id]: !manualOpen[c.id],
                                })
                              }
                              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                            >
                              <Smartphone className="h-4 w-4" />
                              Pay via Telebirr / Bank Ref
                            </button>

                            <button
                              onClick={() => handleChapaPay(c.id)}
                              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <Lock className="h-4 w-4" />
                              Pay with Chapa ({c.currency})
                            </button>
                          </>
                        )}

                        {c.status === "PAYMENT_REVIEW" && (
                          <span className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-800">
                            <Clock className="h-4 w-4" />
                            Waiting for Admin Payment Confirm
                          </span>
                        )}

                        {c.status === "ESCROW_HELD" && (
                          <button
                            onClick={() =>
                              handleContractAction(c.id, "MARK_ACTIVE")
                            }
                            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                          >
                            Confirm Arrival (Mark Active)
                          </button>
                        )}

                        {isEmployer &&
                          ["ESCROW_HELD", "ACTIVE"].includes(c.status) && (
                            <button
                              onClick={() =>
                                handleContractAction(c.id, "RELEASE_ESCROW")
                              }
                              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              {t.jobs.releaseEscrowBtn}
                            </button>
                          )}

                        {isEmployer && c.status === "ESCROW_HELD" && (
                          <button
                            onClick={() =>
                              handleContractAction(c.id, "REFUND_ESCROW")
                            }
                            className="rounded-xl border border-red-200 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                          >
                            {t.jobs.refundEscrowBtn}
                          </button>
                        )}

                        {["ESCROW_HELD", "ACTIVE"].includes(c.status) && (
                          <button
                            onClick={() =>
                              setDisputeOpen({
                                ...disputeOpen,
                                [c.id]: !disputeOpen[c.id],
                              })
                            }
                            className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Open Dispute
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Open Dispute Form */}
                    {disputeOpen[c.id] && (
                      <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs">
                        <p className="mb-2 font-bold text-amber-950">
                          Submit Contract Dispute (Freezes Escrow Pending Admin Review)
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            placeholder="Reason (e.g., Worker no-show / Unpaid overtime)..."
                            value={disputeReason[c.id] || ""}
                            onChange={(e) =>
                              setDisputeReason({
                                ...disputeReason,
                                [c.id]: e.target.value,
                              })
                            }
                            className="rounded-xl border border-amber-300 bg-white px-3 py-2"
                          />
                          <input
                            type="text"
                            placeholder="Supporting details / evidence notes..."
                            value={disputeEvidence[c.id] || ""}
                            onChange={(e) =>
                              setDisputeEvidence({
                                ...disputeEvidence,
                                [c.id]: e.target.value,
                              })
                            }
                            className="rounded-xl border border-amber-300 bg-white px-3 py-2"
                          />
                        </div>
                        <button
                          onClick={() => handleOpenDispute(c.id)}
                          className="mt-2 rounded-xl bg-amber-700 px-4 py-2 font-bold text-white hover:bg-amber-800"
                        >
                          Submit Dispute to Admin
                        </button>
                      </div>
                    )}

                    {/* Dispute History */}
                    {c.disputes.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {c.disputes.map((d) => (
                          <div
                            key={d.id}
                            className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900"
                          >
                            <p className="font-bold">
                              Dispute ({d.status.replaceAll("_", " ")}):{" "}
                              {d.reason}
                            </p>
                            {d.resolutionNote && (
                              <p className="mt-0.5 text-red-800">
                                Admin Resolution: {d.resolutionNote}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Manual Telebirr SuperApp / Anbessa Bank Box */}
                    {isEmployer &&
                      c.status === "PENDING_PAYMENT" &&
                      manualOpen[c.id] && (
                        <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-bold text-blue-950">
                              Send {c.totalEscrowAmount.toLocaleString()}{" "}
                              {c.currency} to:
                            </p>
                            <a
                              href="https://bit.ly/telebirr_SuperApp"
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 font-bold text-white hover:bg-blue-800"
                            >
                              Open Telebirr SuperApp
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>

                          <div className="mt-2 space-y-1 text-blue-900">
                            {TELEBIRR_NUMBER ? (
                              <p>
                                • <strong>Telebirr:</strong> {TELEBIRR_NUMBER} (
                                {ACCOUNT_NAME})
                              </p>
                            ) : null}
                            {ANBESSA_ACCOUNT ? (
                              <p>
                                • <strong>Anbessa / Lion Bank:</strong>{" "}
                                {ANBESSA_ACCOUNT} ({ACCOUNT_NAME})
                              </p>
                            ) : null}
                            {!TELEBIRR_NUMBER && !ANBESSA_ACCOUNT && (
                              <p>
                                • Contact your AmanWork administrator or use Chapa Checkout for active merchant settlement details ({ACCOUNT_NAME}).
                              </p>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap gap-2">
                            <select
                              value={manualMethod[c.id] || "TELEBIRR"}
                              onChange={(e) =>
                                setManualMethod({
                                  ...manualMethod,
                                  [c.id]: e.target.value,
                                })
                              }
                              className="rounded-xl border border-blue-300 bg-white px-3 py-2 font-semibold"
                            >
                              <option value="TELEBIRR">Telebirr SuperApp</option>
                              <option value="ANBESSA_BANK">
                                Anbessa / Lion Bank
                              </option>
                              <option value="CBE">CBE / CBE Birr</option>
                              <option value="WIRE">International Bank Wire</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Enter Transaction Ref / FT No. (e.g., BGA9283...)"
                              value={manualRef[c.id] || ""}
                              onChange={(e) =>
                                setManualRef({
                                  ...manualRef,
                                  [c.id]: e.target.value,
                                })
                              }
                              className="flex-1 rounded-xl border border-blue-300 bg-white px-3 py-2"
                            />
                            <button
                              onClick={() => handleManualSubmit(c.id)}
                              className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-emerald-700"
                            >
                              Submit Reference
                            </button>
                          </div>
                        </div>
                      )}

                    {c.status === "COMPLETED" && !alreadyReviewed && (
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <p className="mb-2 text-xs font-bold text-slate-700">
                          {t.jobs.rateTitle}
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                          <select
                            value={ratings[c.id] || 5}
                            onChange={(e) =>
                              setRatings({
                                ...ratings,
                                [c.id]: Number(e.target.value),
                              })
                            }
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
                          >
                            <option value={5}>5 Stars ★★★★★</option>
                            <option value={4}>4 Stars ★★★★</option>
                            <option value={3}>3 Stars ★★★</option>
                            <option value={2}>2 Stars ★★</option>
                            <option value={1}>1 Star ★</option>
                          </select>
                          <input
                            type="text"
                            placeholder="Write feedback..."
                            value={comments[c.id] || ""}
                            onChange={(e) =>
                              setComments({ ...comments, [c.id]: e.target.value })
                            }
                            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                          />
                          <button
                            onClick={() => handleReview(c.id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
                          >
                            <Star className="h-3.5 w-3.5" />{" "}
                            {t.jobs.submitRatingBtn}
                          </button>
                        </div>
                      </div>
                    )}

                    {c.reviews.length > 0 && (
                      <div className="mt-3 space-y-1 text-xs text-slate-600">
                        {c.reviews.map((rev, idx) => (
                          <p key={idx}>
                            ⭐ <strong>{rev.rating}/5</strong>{" "}
                            {rev.comment ? `— "${rev.comment}"` : ""}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === "post" && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="mb-4 text-lg font-bold text-slate-900">
              {t.jobs.postTitle}
            </h2>

            <form onSubmit={handlePostJob} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.jobs.jobTitleLabel}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Need 25 Harvest Laborers / Housekeeper"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.jobs.categoryLabel}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="DOMESTIC">
                      Domestic Worker (የቤት ሰራተኛ)
                    </option>
                    <option value="DAILY_LABOR">
                      Daily Laborer (የቀን ሰራተኛ)
                    </option>
                    <option value="FARM_LABOR">
                      Farm Laborer (የእርሻ ሰራተኛ)
                    </option>
                    <option value="SKILLED">Skilled / Driver</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {t.jobs.descLabel}
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe duties, working hours, accommodation, and requirements..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Country
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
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
                    {t.jobs.locationLabel}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Bishoftu / Riyadh"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.jobs.workersNeededLabel} (1–500)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={workersNeeded}
                    onChange={(e) => setWorkersNeeded(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    {SUPPORTED_CURRENCIES.map((cur) => (
                      <option key={cur.code} value={cur.code}>
                        {cur.code} — {cur.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Wage per Worker ({currency})
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={wageAmount}
                    onChange={(e) => setWageAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Wage Unit
                  </label>
                  <select
                    value={wageUnit}
                    onChange={(e) => setWageUnit(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="MONTHLY">{t.common.perMonth}</option>
                    <option value="DAILY">{t.common.perDay}</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {t.jobs.submitJobBtn}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-sm text-slate-500">Loading...</div>}
    >
      <JobsWorkspace />
    </Suspense>
  );
}
