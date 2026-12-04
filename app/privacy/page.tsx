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
        <p className="mt-2 text-xs text-slate-500">
          Effective Date: January 1, 2026 • Aligned with Ethiopian Personal Data
          Protection Proclamation No. 1321/2024 & GDPR Principles
        </p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed">
          <p>
            <strong>1. Categories of Personal & Organizational Data:</strong> We
            collect account identity data (full name, international E.164 phone
            number, email address, country, city, preferred currency), company
            registration & agency license records, worker professional profiles,
            verification documents (National/Kebele ID, Passport, business
            licenses, guarantor names and phone numbers), and contract/payment
            audit records.
          </p>
          <p>
            <strong>2. Explicit Consent & Withdrawal:</strong> During
            registration and identity verification upload, users explicitly
            consent to identity, guarantor, and license processing. Users may
            withdraw consent and initiate account deletion at any time directly
            from their Dashboard (&ldquo;Delete My Account&rdquo;) provided no
            funded or disputed contract is currently active.
          </p>
          <p>
            <strong>3. Private Storage, Masking & Third-Party Sharing:</strong>{" "}
            Uploaded identity documents are validated by file signature (magic
            bytes), stored privately in encrypted database storage (never in
            open public directories), and accessible only to the owner and
            authorized administrators. Phone numbers are masked in public/browse
            listings and revealed between matched parties only once Escrow is
            funded. Limited metadata is shared strictly with licensed payment
            gateways (e.g., Chapa) and OTP delivery providers (SMTP /
            AfroMessage).
          </p>
          <p>
            <strong>4. Specific Data Retention Periods:</strong> Active account
            and verification records are retained while the account remains open.
            One-time verification codes (OTPs) are stored only as cryptographic
            hashes and expire within 10 minutes. Upon user-initiated account
            deletion, personal profile details and uploaded ID images are
            permanently erased and PII is anonymized immediately (and within at
            most 30 days for backup cycles), while financial, contract, and
            Escrow audit records are retained in anonymized form for up to 5
            years to comply with tax, anti-fraud, and accounting laws.
          </p>
          <p>
            <strong>5. Security Controls & Breach Notification:</strong> All
            traffic is encrypted in transit via HTTPS/TLS. Passwords use bcrypt
            hashing, sessions use HMAC-signed HttpOnly cookies with server-side
            session revocation, endpoints enforce rate limiting, and sensitive
            actions are logged in an audit trail. In the event of a confirmed
            personal data breach, affected users and relevant data protection
            authorities will be notified within 72 hours.
          </p>
          <p>
            <strong>
              6. Your Rights (Access, Correction, Portability & Erasure):
            </strong>{" "}
            Users can directly export all their personal account records in JSON
            format (&ldquo;Download My Data&rdquo;), revoke all active sessions
            (&ldquo;Sign Out All Devices&rdquo;), or permanently delete and
            anonymize their account from the Dashboard, or contact the platform
            Data Protection Administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
