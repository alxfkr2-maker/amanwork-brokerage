"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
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

export default function AdminPage() {
  const [docs, setDocs] = useState<AdminDoc[]>([]);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchDocs() {
      const res = await fetch("/api/admin/verifications");
      if (cancelled) return;

      if (res.status === 403) {
        setError("Access Denied: Only ADMIN accounts can view this page.");
        setLoading(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setDocs(data.docs || []);
      }
      setLoading(false);
    }

    fetchDocs();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function handleDecision(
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

    if (res.ok) {
      setRefreshKey((k) => k + 1);
    }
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
              Admin Verification Panel
            </h1>
            <p className="text-sm text-slate-500">
              Review IDs, business licenses, and guarantors to verify accounts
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
              Tip: Run <code>npx prisma studio</code> in a new terminal, open the{" "}
              <strong>User</strong> table, and change your user role to{" "}
              <strong>ADMIN</strong> to test this panel.
            </p>
          </div>
        )}

        {!loading && !error && docs.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No verification requests submitted yet.
          </div>
        )}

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
                    title="Click to view full image"
                  >
                    <img
                      src={doc.docImageUrl}
                      alt={doc.docType}
                      className="h-28 w-40 rounded-xl border object-cover hover:opacity-90"
                    />
                  </a>

                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">
                        {doc.user.fullName}
                      </h2>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {doc.user.role}
                      </span>
                      {doc.user.isVerified && (
                        <BadgeCheck className="h-5 w-5 text-emerald-600" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      Phone: {doc.user.phone}{" "}
                      {doc.user.city ? `• ${doc.user.city}` : ""}
                    </p>
                    <p className="mt-2 text-sm font-medium text-slate-800">
                      {doc.docType.replace("_", " ")} — Number: {doc.docNumber}
                    </p>
                    {doc.guarantorName && (
                      <p className="text-xs text-slate-600">
                        Guarantor: {doc.guarantorName} ({doc.guarantorPhone})
                      </p>
                    )}
                    <p className="mt-2 text-xs font-bold">
                      Status:{" "}
                      <span
                        className={
                          doc.status === "APPROVED"
                            ? "text-emerald-700"
                            : doc.status === "REJECTED"
                            ? "text-red-700"
                            : "text-amber-700"
                        }
                      >
                        {doc.status}
                      </span>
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
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDecision(doc.id, "APPROVED")}
                      className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-4 w-4" /> Approve
                    </button>
                    <button
                      onClick={() => handleDecision(doc.id, "REJECTED")}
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
      </div>
    </div>
  );
}