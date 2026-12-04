"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  FileUp,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";

interface VerificationDoc {
  id: string;
  docType: string;
  docNumber: string;
  docImageUrl: string;
  guarantorName: string | null;
  guarantorPhone: string | null;
  guarantorVerified: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminNote: string | null;
}

export default function VerifyPage() {
  const { t } = useLang();

  const [docType, setDocType] = useState("NATIONAL_ID");
  const [docNumber, setDocNumber] = useState("");
  const [guarantorName, setGuarantorName] = useState("");
  const [guarantorPhone, setGuarantorPhone] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [docs, setDocs] = useState<VerificationDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchDocs() {
      const res = await fetch("/api/verify");
      if (!cancelled && res.ok) {
        const data = await res.json();
        setDocs(data.docs || []);
      }
    }

    fetchDocs();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!file) {
      setError("Please select an ID or License photo.");
      return;
    }

    if (!consentGiven) {
      setError(
        "Please confirm consent for private identity & guarantor verification."
      );
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("docType", docType);
      formData.append("docNumber", docNumber);
      formData.append("guarantorName", guarantorName);
      formData.append("guarantorPhone", guarantorPhone);
      formData.append("consentGiven", "true");
      formData.append("file", file);

      const res = await fetch("/api/verify", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
      } else {
        setSuccess(
          "Verification submitted privately! Admin will review your document shortly."
        );
        setDocNumber("");
        setGuarantorName("");
        setGuarantorPhone("");
        setConsentGiven(false);
        setFile(null);
        setRefreshKey((k) => k + 1);
      }
    } catch {
      setError("Network error while uploading.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.common.backDashboard}
          </Link>
          <LanguageSwitcher />
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {t.verify.title}
              </h1>
              <p className="text-xs text-slate-500">{t.verify.subtitle}</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  {t.verify.docType}
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                >
                  <option value="NATIONAL_ID">National / Fayda ID</option>
                  <option value="KEBELE_ID">Kebele ID</option>
                  <option value="PASSPORT">International Passport</option>
                  <option value="BUSINESS_LICENSE">
                    Company / Agency Business License
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  {t.verify.docNumber}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., ETH-1234567"
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  {t.verify.guarantorName}
                </label>
                <input
                  type="text"
                  placeholder="Recommended for workers"
                  value={guarantorName}
                  onChange={(e) => setGuarantorName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  {t.verify.guarantorPhone}
                </label>
                <input
                  type="tel"
                  placeholder="e.g., +251911000000"
                  value={guarantorPhone}
                  onChange={(e) => setGuarantorPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Upload ID / License Photo (JPG, PNG, WEBP — Max 2MB)
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-sm text-slate-600 hover:border-emerald-500">
                <FileUp className="h-5 w-5 text-emerald-600" />
                <span>{file ? file.name : t.verify.selectFile}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-emerald-600"
              />
              <span>
                I explicitly consent to AmanWork privately storing and verifying my identity document and contacting my guarantor solely for employment trust & compliance checks. Files are validated and never stored in public directories.
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.verify.submitBtn}
            </button>
          </form>
        </div>

        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            {t.verify.historyTitle}
          </h2>
          {docs.length === 0 ? (
            <p className="text-sm text-slate-500">
              No verification documents uploaded yet.
            </p>
          ) : (
            <div className="space-y-4">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={doc.docImageUrl}
                      alt={doc.docType}
                      className="h-16 w-24 rounded-lg border object-cover"
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {doc.docType.replace("_", " ")} — {doc.docNumber}
                      </p>
                      {doc.guarantorName && (
                        <p className="text-xs text-slate-500">
                          Guarantor: {doc.guarantorName} ({doc.guarantorPhone})
                          {doc.guarantorVerified && " • Guarantor Verified"}
                        </p>
                      )}
                      {doc.adminNote && (
                        <p className="mt-1 text-xs text-red-600">
                          Admin Note: {doc.adminNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    {doc.status === "APPROVED" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                        <BadgeCheck className="h-3.5 w-3.5" />{" "}
                        {t.common.approved}
                      </span>
                    )}
                    {doc.status === "PENDING" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                        <Clock className="h-3.5 w-3.5" /> {t.common.pending}
                      </span>
                    )}
                    {doc.status === "REJECTED" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
                        <XCircle className="h-3.5 w-3.5" />{" "}
                        {t.common.rejected}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
