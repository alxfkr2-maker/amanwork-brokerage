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
          Terms of Service & Commercial Recruitment Agreement
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Effective Date: January 1, 2026 • AmanWork Digital Workforce & SaaS Platform
        </p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed">
          <p>
            <strong>1. Platform Role & Licensing Scope:</strong> AmanWork
            operates as a B2B/B2C workforce technology and SaaS marketplace
            connecting verified employers, organizations, and licensed private
            employment agencies with domestic, daily, agricultural, and skilled
            workers. Employers and licensed recruitment agencies remain solely
            responsible for obtaining and maintaining applicable recruitment or
            employer licenses (including Ethiopian Labour Proclamation No.
            1156/2019 Article 175 where applicable) and complying with local
            minimum-wage, working-hour, and workplace-safety laws.
          </p>
          <p>
            <strong>2. Digital Contract Formation & Immutability:</strong> A
            digital placement agreement becomes binding when an employer or
            verified organization sends an offer stating the agreed wage,
            currency, scope of work, and 10% employer fee breakdown, and the
            worker explicitly clicks &ldquo;Accept Contract&rdquo; on the
            platform. Once accepted and locked, contract financial terms cannot
            be unilaterally altered.
          </p>
          <p>
            <strong>3. Employer-Paid 10% Service Fee (Zero Worker Fee):</strong>{" "}
            In alignment with ILO Fair Recruitment Principles, the standardized
            10% platform fee is paid solely by the employer or hiring company on
            top of the agreed wage. Workers receive 100% of their agreed wage
            with zero recruitment deductions.
          </p>
          <p>
            <strong>4. Payment Processing & Custody Disclosure:</strong>{" "}
            AmanWork does not act as a deposit-taking bank or regulated
            custodial financial institution, and internal contract records do
            not represent bank deposits. Online checkout transactions (ETB/USD
            where approved) are processed by licensed third-party payment
            providers (such as Chapa) subject to provider terms and webhook
            verification. Manual Telebirr or bank transfer references submitted
            by employers are verified by platform administrators before moving a
            contract into held status.
          </p>
          <p>
            <strong>5. Cancellations, No-Shows & Refunds:</strong> If a worker
            fails to report for duty or an employer cancels prior to arrival
            confirmation (before the contract moves to ACTIVE status), the
            employer may request cancellation & refund. Verified online or bank
            refunds are processed within 3–5 business days according to the
            underlying payment provider&apos;s settlement schedule.
          </p>
          <p>
            <strong>6. Dispute Resolution Process:</strong> Once a contract is
            funded or active, either the employer or worker may submit a formal
            Dispute with written reasons and supporting evidence. Contract funds
            remain frozen while platform administrators review evidence and
            issue a release, refund, or split decision within 72 hours.
          </p>
          <p>
            <strong>7. Multi-Company Isolation & Account Conduct:</strong>{" "}
            Organizations must ensure only authorized staff access their company
            workspace. Submitting forged IDs, fake job postings, duplicate
            payment references, or attempting unauthorized cross-company access
            will result in immediate suspension and audit logging.
          </p>
          <p>
            <strong>8. Limitation of Liability:</strong> AmanWork verifies
            uploaded documents, company registrations, and guarantor records on
            a commercially reasonable basis but is not an employer of record and
            is not liable for indirect or consequential workplace damages beyond
            the platform service fee paid for the affected contract.
          </p>
          <p>
            <strong>9. Governing Law & Jurisdiction:</strong> These Terms are
            governed by the laws of the Federal Democratic Republic of Ethiopia,
            without prejudice to mandatory statutory consumer or labor
            protections in a user&apos;s jurisdiction.
          </p>
        </div>
      </div>
    </div>
  );
}
