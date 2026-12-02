"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Check,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

interface AdminDoc {
  id: string;
  docType: string;
  docNumber: string;
  docImageUrl: string;
  guarantorName: string | null;
  guarantorPhone: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminNote: string | null;
  user: {
    id: string;
    fullName: string;
    phone: string;
    role: string;
    city: string | null;
    isVerified: boolean;
  };
}

interface AdminJob {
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
    fullName: string;
    phone: string;
    role: string;
    isVerified: boolean;
  };
}

export default function AdminPage() {
  const [docs, setDocs] = useState<AdminDoc[]>([]);
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchAdminData() {
      const [docRes, jobRes] = await Promise.all([
        fetch("/api/admin/verifications"),
        fetch("/api/admin/jobs"),
      ]);
      if (cancelled) return;

      if (docRes.status === 403 || jobRes.status === 403) {
        setError("Access Denied: Only ADMIN accounts can view this page.");
        setLoading(false);
        return;
      }
      if (docRes.ok) {
        const d = await docRes.json();
        setDocs(d.docs || []);
      }
      if (jobRes.ok) {
        const j = await jobRes.json();
        setJobs(j.jobs || []);
      }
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

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Admin Verification & Moderation Panel
            </h1>
            <p className="text-sm text-slate-500">
              Approve IDs/guarantors and block fake job listings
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
            <p className="mt-2 text-xs text-red-700">
              Tip: Run <code>npx prisma studio</code>, open <strong>User</strong>,
              and change your role to <strong>ADMIN</strong>.
            </p>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Section 1: ID Verifications */}
            <h2 className="mb-3 mt-6 text-lg font-bold text-slate-900">
              1. Identity & Guarantor Verifications ({docs.length})
            </h2>
            {docs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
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
                        <a
                          href={doc.docImageUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <img
                            src={doc.docImageUrl}
                            alt={doc.docType}
                            className="h-28 w-40 rounded-xl border object-cover"
                          />
                        </a>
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
                            Phone: {doc.user.phone}
                          </p>
                          <p className="mt-1 text-sm font-medium text-slate-800">
                            {doc.docType.replace("_", " ")} — {doc.docNumber}
                          </p>
                          {doc.guarantorName && (
                            <p className="text-xs text-slate-600">
                              Guarantor: {doc.guarantorName} ({doc.guarantorPhone})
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

            {/* Section 2: Anti-Fake Job Moderation */}
            <h2 className="mb-3 mt-10 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Briefcase className="h-5 w-5 text-emerald-600" />
              2. Job Listing Moderation — Anti-Fake Control ({jobs.length})
            </h2>
            {jobs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                No job listings submitted yet.
              </div>
            ) : (
              <div className="space-y-4">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <h3 className="font-bold text-slate-900">{job.title}</h3>
                      <p className="text-xs text-slate-600">{job.description}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Employer: {job.employer.fullName} ({job.employer.phone}) •{" "}
                        {job.location} • {job.workersNeeded} worker(s) •{" "}
                        {job.wageAmount.toLocaleString()} ETB / {job.wageUnit}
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
          </>
        )}
      </div>
    </div>
  );
}