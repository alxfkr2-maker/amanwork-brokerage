import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

export default function PrivacyPage() {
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
          <Lock className="h-6 w-6 text-emerald-600" />
          Privacy & Data Protection Policy
        </h1>
        <p className="mt-2 text-xs text-slate-500">Effective Date: 2026</p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed">
          <p>
            <strong>1. Data We Collect:</strong> We collect account details
            (name, international phone number, optional email, city), worker
            skills, verification documents (ID/license images, guarantor
            contacts), and contract transaction logs.
          </p>
          <p>
            <strong>2. Protection of ID Documents:</strong> Uploaded identity
            and guarantor documents are stored in private database records and
            are strictly restricted to authorized platform administrators for
            verification purposes—never exposed publicly.
          </p>
          <p>
            <strong>3. Security Measures:</strong> Passwords are encrypted using
            bcrypt hashing, authentication sessions use signed HTTP-only
            cookies, and OTP endpoints are rate-limited against abuse.
          </p>
          <p>
            <strong>4. Contact & Deletion:</strong> Users may request review or
            removal of their account data through the platform administrator.
          </p>
        </div>
      </div>
    </div>
  );
}