"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Smartphone,
  Star,
  Users,
} from "lucide-react";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";

interface JobItem {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  workersNeeded: number;
  wageAmount: number;
  wageUnit: string;
  moderationStatus: "PENDING" | "APPROVED" | "REJECTED";
  employer: {
    id: string;
    fullName: string;
    role: string;
    isVerified: boolean;
  };
}

interface ContractItem {
  id: string;
  employerId: string;
  workerId: string;
  agreedWage: number;
  commissionAmount: number;
  totalEscrowAmount: number;
  status: string;
  employer: { id: string; fullName: string; phone: string };
  worker: { id: string; fullName: string; phone: string };
  job: { title: string; workersNeeded: number } | null;
  escrow: {
    amountHeld: number;
    commissionFee: number;
    paymentRef: string | null;
    status: string;
  } | null;
  reviews: { reviewerId: string; rating: number; comment: string | null }[];
}

const TELEBIRR_NUMBER =
  process.env.NEXT_PUBLIC_TELEBIRR_NUMBER || "0911-00-00-00";
const ANBESSA_ACCOUNT =
  process.env.NEXT_PUBLIC_ANBESSA_ACCOUNT || "1000-xxxx-xxxx (Lion Bank)";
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
      : "jobs";
  const hireWorkerId = searchParams.get("hireWorkerId");
  const initialWage = searchParams.get("wage") || "3000";
  const verifyTx = searchParams.get("verifyTx");

  const [tab, setTab] = useState<"jobs" | "contracts" | "post">(
    hireWorkerId ? "contracts" : initialTab
  );
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [directWage, setDirectWage] = useState(initialWage);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("DOMESTIC");
  const [location, setLocation] = useState("");
  const [workersNeeded, setWorkersNeeded] = useState("1");
  const [wageAmount, setWageAmount] = useState("3500");
  const [wageUnit, setWageUnit] = useState("MONTHLY");

  // Manual Telebirr / Anbessa Bank state per contract
  const [manualOpen, setManualOpen] = useState<Record<string, boolean>>({});
  const [manualMethod, setManualMethod] = useState<Record<string, string>>({});
  const [manualRef, setManualRef] = useState<Record<string, string>>({});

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
          setMsg("Chapa payment verified! Funds are now safely locked in Escrow.");
        }
      }

      const [jobsRes, contractsRes] = await Promise.all([
        fetch("/api/jobs"),
        fetch("/api/contracts"),
      ]);

      if (!cancelled && jobsRes.ok) {
        const jData = await jobsRes.json();
        setJobs(jData.jobs || []);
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
        location,
        workersNeeded: Number(workersNeeded),
        wageAmount: Number(wageAmount),
        wageUnit,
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

  async function handleCreateContract(payload: {
    workerId?: string;
    jobId?: string;
    agreedWage?: number;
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
    setMsg("Contract created with 10% standardized fee! Proceed to pay Escrow.");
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

    await handleEscrowAction(contractId, "PAY_ESCROW");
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
      "Payment reference submitted! Admin will verify your Telebirr / Anbessa transfer shortly."
    );
    setManualOpen({ ...manualOpen, [contractId]: false });
    setRefreshKey((k) => k + 1);
  }

  async function handleEscrowAction(
    contractId: string,
    action: "PAY_ESCROW" | "RELEASE_ESCROW" | "REFUND_ESCROW"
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
    if (action === "PAY_ESCROW")
      setMsg(
        "Escrow funded (Simulation mode — use Telebirr / Anbessa Bank or add Chapa Key)."
      );
    if (action === "RELEASE_ESCROW")
      setMsg("Escrow funds released! Contract marked Completed.");
    if (action === "REFUND_ESCROW")
      setMsg("Contract cancelled and Escrow funds refunded.");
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
    setMsg("Thank you! Your rating has been saved.");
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
            <p className="text-sm text-slate-500">{t.jobs.subtitle}</p>
          </div>

          <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
            <button
              onClick={() => setTab("jobs")}
              className={`rounded-lg px-3.5 py-2 ${
                tab === "jobs"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t.jobs.openJobsTab} ({jobs.length})
            </button>
            <button
              onClick={() => setTab("contracts")}
              className={`rounded-lg px-3.5 py-2 ${
                tab === "contracts"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t.jobs.contractsTab} ({contracts.length})
            </button>
            <button
              onClick={() => setTab("post")}
              className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-2 ${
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
              Confirm Direct Hire Contract (10% Standardized Commission)
            </h2>
            <div className="mt-3 flex flex-wrap items-end gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-emerald-900">
                  Agreed Wage ({t.common.etb})
                </label>
                <input
                  type="number"
                  min={100}
                  value={directWage}
                  onChange={(e) => setDirectWage(e.target.value)}
                  className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="text-xs text-emerald-900">
                <p>
                  10% Fee:{" "}
                  <strong>
                    {previewCommission.toLocaleString()} {t.common.etb}
                  </strong>
                </p>
                <p>
                  Total Escrow:{" "}
                  <strong>
                    {(previewWage + previewCommission).toLocaleString()}{" "}
                    {t.common.etb}
                  </strong>
                </p>
              </div>
              <button
                onClick={() =>
                  handleCreateContract({
                    workerId: hireWorkerId,
                    agreedWage: previewWage,
                  })
                }
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                Create Contract & Proceed to Escrow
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
              jobs.map((job) => (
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
                          <MapPin className="h-3.5 w-3.5" /> {job.location}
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
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-extrabold text-slate-900">
                        {job.wageAmount.toLocaleString()} {t.common.etb}
                      </p>
                      <p className="text-xs text-slate-500">
                        {job.wageUnit === "DAILY"
                          ? t.common.perDay
                          : t.common.perMonth}
                      </p>

                      {job.moderationStatus === "APPROVED" &&
                        job.employer.id !== currentUserId && (
                          <button
                            onClick={() => handleCreateContract({ jobId: job.id })}
                            className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            Apply & Lock Contract
                          </button>
                        )}
                    </div>
                  </div>
                </div>
              ))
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
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                          {c.status.replace("_", " ")}
                        </span>
                        <h3 className="mt-2 text-lg font-bold text-slate-900">
                          {c.job ? c.job.title : "Direct Worker Hire"}
                        </h3>
                        <p className="text-sm text-slate-600">
                          <strong>{c.employer.fullName}</strong> (
                          {c.employer.phone}) {" • "}
                          <strong>{c.worker.fullName}</strong> ({c.worker.phone})
                        </p>

                        <div className="mt-3 flex flex-wrap gap-4 rounded-xl bg-slate-50 p-3 text-xs">
                          <span>
                            Wage:{" "}
                            <strong>
                              {c.agreedWage.toLocaleString()} {t.common.etb}
                            </strong>
                          </span>
                          <span className="text-emerald-700">
                            10% Commission:{" "}
                            <strong>
                              {c.commissionAmount.toLocaleString()}{" "}
                              {t.common.etb}
                            </strong>
                          </span>
                          <span>
                            Total Escrow:{" "}
                            <strong>
                              {c.totalEscrowAmount.toLocaleString()}{" "}
                              {t.common.etb}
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
                              Pay via Telebirr / Anbessa Bank
                            </button>

                            <button
                              onClick={() => handleChapaPay(c.id)}
                              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <Lock className="h-4 w-4" />
                              {t.jobs.payChapaBtn}
                            </button>
                          </>
                        )}

                        {c.status === "PAYMENT_REVIEW" && (
                          <span className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-800">
                            <Clock className="h-4 w-4" />
                            Waiting for Admin Payment Confirm
                          </span>
                        )}

                        {isEmployer && c.status === "ESCROW_HELD" && (
                          <>
                            <button
                              onClick={() =>
                                handleEscrowAction(c.id, "RELEASE_ESCROW")
                              }
                              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              {t.jobs.releaseEscrowBtn}
                            </button>
                            <button
                              onClick={() =>
                                handleEscrowAction(c.id, "REFUND_ESCROW")
                              }
                              className="rounded-xl border border-red-200 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                            >
                              {t.jobs.refundEscrowBtn}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Manual Telebirr SuperApp / Anbessa Bank Box */}
                    {isEmployer &&
                      c.status === "PENDING_PAYMENT" &&
                      manualOpen[c.id] && (
                        <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-bold text-blue-950">
                              Send{" "}
                              {c.totalEscrowAmount.toLocaleString()}{" "}
                              {t.common.etb} to:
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
                            <p>
                              • <strong>Telebirr:</strong> {TELEBIRR_NUMBER} (
                              {ACCOUNT_NAME})
                            </p>
                            <p>
                              • <strong>Anbessa / Lion Bank:</strong>{" "}
                              {ANBESSA_ACCOUNT} ({ACCOUNT_NAME})
                            </p>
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
                    placeholder="e.g., Need 10 Harvest Laborers / Housekeeper"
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
                  placeholder="Describe duties, working hours, and requirements..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.jobs.locationLabel}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Bishoftu"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.jobs.workersNeededLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={workersNeeded}
                    onChange={(e) => setWorkersNeeded(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.jobs.wageLabel}
                  </label>
                  <input
                    type="number"
                    min={50}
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