import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-800">
      <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-emerald-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <FileText className="h-6 w-6 text-emerald-600" />
          Terms of Service
        </h1>
        <p className="mt-2 text-xs text-slate-500">Effective Date: 2026</p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed">
          <p>
            <strong>1. Platform Role:</strong> AmanWork operates as a verified
            digital workforce and labor brokerage platform connecting employers
            with domestic, agricultural, daily, and skilled workers.
          </p>
          <p>
            <strong>2. Standardized 10% Service Fee:</strong> Every contract
            created on AmanWork applies a transparent 10% brokerage service fee
            calculated upfront on the agreed wage.
          </p>
          <p>
            <strong>3. Escrow Protection:</strong> Funds deposited into Escrow
            are held pending confirmation of worker arrival or placement
            fulfillment. Employers may cancel and request a refund prior to
            release in accordance with platform dispute procedures.
          </p>
          <p>
            <strong>4. Identity & Conduct:</strong> Users must provide accurate
            identification, guarantor information, and truthful job listings.
            Fraudulent posts or fake references result in permanent account
            suspension.
          </p>
        </div>
      </div>
    </div>
  );
}