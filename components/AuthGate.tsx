"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Users,
  Building2,
  Briefcase,
  Scale,
  BadgeCheck,
  Calculator,
  CheckCircle2,
  FileCheck2,
  ArrowRight,
} from "lucide-react";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";
import AuthBox, { AuthMode } from "@/components/AuthBox";

const gateText = {
  en: {
    brand: "Aman",
    brandAccent: "Work",
    sub: "International Verified Workforce Network",
    headline: "Welcome to your verified workforce community",
    exploreTitle: "Explore verified workforce & hiring sectors",
    exploreDesc:
      "Connect employers, licensed recruitment agencies, commercial farms, and households with ID- and guarantor-verified professionals.",
    ctaBanner: "Post your job for millions of verified workers & teams",
  },
  am: {
    brand: "አማን",
    brandAccent: "ዎርክ",
    sub: "ዓለም አቀፍ የተረጋገጠ የሰራተኛ አውታረ መረብ",
    headline: "ወደ ተረጋገጠው የሰራተኛ እና የድርጅት ማህበረሰብ እንኳን በደህና መጡ",
    exploreTitle: "የተረጋገጡ የስራ ዘርፎችን እና ባለሙያዎችን ያስሱ",
    exploreDesc:
      "ድርጅቶችን፣ ህጋዊ የቅጥር ኤጀንሲዎችን፣ አርሶ አደሮችን እና ቤተሰቦችን መታወቂያና ዋስትና ካላቸው ሰራተኞች ጋር ያገናኛል።",
    ctaBanner: "ስራዎን ለተረጋገጡ ሰራተኞች እና ቡድኖች ይለጥፉ",
  },
  ti: {
    brand: "ኣማን",
    brandAccent: "ዎርክ",
    sub: "ዓለምለኻዊ ዝተረጋገጸ መርበብ ሰራሕተኛታት",
    headline: "ናብቲ ዝተረጋገጸ ማሕበረሰብ ሰራሕተኛታትን ትካላትን እንቋዕ ብደሓን መጻእኩም",
    exploreTitle: "ዝተረጋገጹ ዓውድታት ስራሕን ሰራሕተኛታትን ርኣዩ",
    exploreDesc:
      "ንትካላት፣ ሕጋዊ ኤጀንሲታት፣ ሓረስቶትን ስድራቤታትን ምስ መንነትን ውሕስናን ዘለዎም ሰራሕተኛታት የራኽብ።",
    ctaBanner: "ስራሕኩም ንዝተረጋገጹ ሰራሕተኛታትን ጉጅለታትን ለጥፉ",
  },
};

const sectorPills = [
  "Domestic & Childcare",
  "Commercial Farming",
  "Construction & Daily Labor",
  "Skilled Trades & Drivers",
  "Hospitality & Cleaning",
  "Licensed Employment Agencies",
  "Multi-Site Bulk Hiring",
  "ETB • USD • EUR • GBP • AED",
];

export default function AuthGate() {
  const { lang } = useLang();
  const g = gateText[lang];

  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [selectedRole, setSelectedRole] = useState<
    "COMPANY" | "HOUSEHOLD" | "INVESTOR_FARMER" | "WORKER" | "BROKER"
  >("COMPANY");

  function openRegisterAs(
    role: "COMPANY" | "HOUSEHOLD" | "INVESTOR_FARMER" | "WORKER" | "BROKER"
  ) {
    setSelectedRole(role);
    setAuthMode("register");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openSignIn() {
    setAuthMode("login");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      {/* LinkedIn-Style Clean White Top Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1128px] items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-1.5">
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">
              {g.brand}
            </span>
            <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-xl font-extrabold tracking-tight text-white">
              {g.brandAccent}
            </span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-6">
            <nav className="hidden items-center gap-6 text-xs text-slate-600 md:flex">
              <a
                href="#explore"
                className="flex flex-col items-center gap-1 hover:text-slate-950"
              >
                <Users className="h-5 w-5" />
                <span>Workers</span>
              </a>
              <a
                href="#companies"
                className="flex flex-col items-center gap-1 hover:text-slate-950"
              >
                <Building2 className="h-5 w-5" />
                <span>Companies</span>
              </a>
              <a
                href="#how-it-works"
                className="flex flex-col items-center gap-1 hover:text-slate-950"
              >
                <Briefcase className="h-5 w-5" />
                <span>Jobs</span>
              </a>
              <a
                href="#pricing"
                className="flex flex-col items-center gap-1 hover:text-slate-950"
              >
                <Calculator className="h-5 w-5" />
                <span>Pricing</span>
              </a>
              <a
                href="#compliance"
                className="flex flex-col items-center gap-1 hover:text-slate-950"
              >
                <Scale className="h-5 w-5" />
                <span>Trust</span>
              </a>
            </nav>

            <div className="hidden h-7 w-px bg-slate-200 md:block" />

            <LanguageSwitcher />

            <button
              type="button"
              onClick={() => openRegisterAs("COMPANY")}
              className="hidden rounded-full px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:inline-flex"
            >
              Join now
            </button>
            <button
              type="button"
              onClick={openSignIn}
              className="rounded-full border border-emerald-700 px-5 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Hero (Clean White Canvas, Editorial Headline + Inline Sign In + Custom Illustration) */}
      <main className="mx-auto grid w-full max-w-[1128px] items-center gap-10 px-4 py-10 lg:grid-cols-12 lg:py-14">
        <div className="lg:col-span-6">
          <h1 className="mb-6 text-3xl font-light leading-[1.18] tracking-tight text-[#8f5849] sm:text-5xl">
            {g.headline}
          </h1>

          <AuthBox
            externalMode={authMode}
            externalRole={selectedRole}
            onModeChange={setAuthMode}
            onRoleChange={setSelectedRole}
          />
        </div>

        {/* Clean Editorial Workforce Network Illustration */}
        <div className="hidden lg:col-span-6 lg:flex lg:justify-end">
          <div className="relative w-full max-w-[520px]">
            <svg
              viewBox="0 0 560 460"
              className="h-auto w-full"
              role="img"
              aria-label="Verified professionals, companies, and digital contracts connected on AmanWork"
            >
              {/* Soft warm backdrop circle */}
              <circle cx="305" cy="225" r="195" fill="#f3f2ef" />
              <circle cx="305" cy="225" r="158" fill="#e8f3ee" />

              {/* Bookshelf / Office window accents */}
              <rect x="335" y="95" width="120" height="145" rx="12" fill="#ffffff" stroke="#d6d3cd" strokeWidth="2" />
              <rect x="352" y="114" width="86" height="10" rx="5" fill="#059669" opacity="0.2" />
              <rect x="352" y="134" width="64" height="8" rx="4" fill="#cbd5e1" />
              <rect x="352" y="158" width="86" height="24" rx="6" fill="#ecfdf5" stroke="#10b981" strokeWidth="1.5" />
              <circle cx="366" cy="170" r="6" fill="#059669" />
              <path d="M363 170 l2 2 l4 -4" stroke="#ffffff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
              <rect x="378" y="167" width="48" height="6" rx="3" fill="#065f46" />
              <rect x="352" y="194" width="86" height="24" rx="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
              <rect x="364" y="203" width="58" height="6" rx="3" fill="#64748b" />

              {/* Verified Shield Card */}
              <rect x="95" y="90" width="142" height="88" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
              <circle cx="123" cy="118" r="14" fill="#d1fae5" />
              <path d="M117 118 l4 4 l8 -8" stroke="#047857" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <rect x="146" y="110" width="74" height="7" rx="3.5" fill="#0f172a" />
              <rect x="146" y="123" width="52" height="6" rx="3" fill="#64748b" />
              <rect x="112" y="146" width="108" height="16" rx="8" fill="#059669" />
              <text x="166" y="157" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">
                100% WAGE TO WORKER
              </text>

              {/* Seated Chair & Professional */}
              <path d="M180 280 C180 250, 270 250, 275 305 L275 340 L195 340 Z" fill="#cbd5e1" />
              <rect x="205" y="340" width="12" height="58" rx="4" fill="#475569" />
              <rect x="252" y="340" width="12" height="58" rx="4" fill="#475569" />

              {/* Person legs & shoes */}
              <path d="M235 288 L302 292 L316 378 L292 382 L280 315 L220 312 Z" fill="#334155" />
              <ellipse cx="312" cy="388" rx="22" ry="9" fill="#d97706" opacity="0.85" />

              {/* Person torso & head */}
              <path d="M208 210 C208 188, 250 188, 255 215 L265 292 L205 292 Z" fill="#065f46" />
              <circle cx="232" cy="166" r="22" fill="#7c4a2d" />
              <path d="M212 162 C214 142, 248 140, 252 160 C244 152, 222 152, 212 162 Z" fill="#0f172a" />

              {/* Arms & Laptop */}
              <path d="M248 220 L292 246 L312 244" stroke="#7c4a2d" strokeWidth="11" strokeLinecap="round" fill="none" />
              <path d="M298 205 L318 248 L368 248 L352 205 Z" fill="#1e293b" />
              <rect x="315" y="246" width="58" height="6" rx="3" fill="#475569" />

              {/* Floating Company & Contract Node */}
              <rect x="348" y="295" width="160" height="82" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
              <rect x="364" y="313" width="28" height="28" rx="8" fill="#0f172a" />
              <rect x="372" y="321" width="12" height="12" rx="2" fill="#10b981" />
              <rect x="402" y="315" width="88" height="7" rx="3.5" fill="#0f172a" />
              <rect x="402" y="328" width="66" height="6" rx="3" fill="#64748b" />
              <rect x="364" y="352" width="126" height="10" rx="5" fill="#d1fae5" />
            </svg>
          </div>
        </div>
      </main>

      {/* LinkedIn-Style "Explore" Band */}
      <section id="explore" className="bg-[#f3f2ef] py-14">
        <div className="mx-auto grid max-w-[1128px] items-center gap-8 px-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <h2 className="text-2xl font-light text-slate-900 sm:text-4xl">
              {g.exploreTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {g.exploreDesc}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 md:col-span-7">
            {sectorPills.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => openRegisterAs("WORKER")}
                className="rounded-full border border-slate-500 bg-transparent px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-900 hover:bg-white"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Warm CTA Band for Companies & Employers */}
      <section id="companies" className="bg-[#f1ece5] py-14">
        <div className="mx-auto flex max-w-[1128px] flex-wrap items-center justify-between gap-6 px-4">
          <div className="max-w-xl">
            <h2 className="text-2xl font-light text-[#b24020] sm:text-4xl">
              {g.ctaBanner}
            </h2>
            <p className="mt-2 text-sm text-slate-700">
              Create an organization-isolated workspace for your company, commercial farm, or licensed agency—post bulk jobs (up to 500 workers), shortlist applicants, and export CSV contract ledgers.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openRegisterAs("COMPANY")}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-700 bg-white px-6 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
          >
            Post a job / Register Company
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto w-full max-w-[1128px] px-4 py-14">
        <div className="mb-8">
          <h2 className="text-2xl font-light text-slate-900 sm:text-3xl">
            How AmanWork works from login to settlement
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <BadgeCheck className="mb-3 h-7 w-7 text-emerald-700" />
            <h3 className="font-semibold text-slate-900">
              1. Verify Identity & Company License
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Workers verify National/Kebele ID or Passport with guarantor contacts. Companies verify commercial registration, tax ID, and agency licenses.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <FileCheck2 className="mb-3 h-7 w-7 text-emerald-700" />
            <h3 className="font-semibold text-slate-900">
              2. Shortlist & Sign Digital Terms
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Employers review moderated applicants, shortlist candidates, and send immutable digital contract offers accepted directly by the worker.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <ShieldCheck className="mb-3 h-7 w-7 text-emerald-700" />
            <h3 className="font-semibold text-slate-900">
              3. Pay, Track & Resolve Disputes
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Pay via Chapa (ETB/USD) or admin-verified bank/Telebirr transfer references, confirm arrival, rate performance, or escalate disputes safely.
            </p>
          </div>
        </div>
      </section>

      {/* Transparent Pricing */}
      <section id="pricing" className="border-y border-slate-200 bg-[#f3f2ef] py-14">
        <div className="mx-auto max-w-[1128px] px-4">
          <h2 className="mb-8 text-2xl font-light text-slate-900 sm:text-3xl">
            Transparent international pricing
          </h2>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-bold text-slate-900">Workers & Professionals</h3>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                Free (0% Fee)
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  100% of agreed wage with zero deductions
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Masked contact privacy until Escrow is held
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Digital contract & dispute protection
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border-2 border-emerald-700 bg-white p-6">
              <h3 className="font-bold text-slate-900">
                Households & Individual Employers
              </h3>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                10% Employer Fee
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Paid only on finalized hiring contracts
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Pre-arrival cancellation protection
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Verified reviews after completion
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white">
              <h3 className="font-bold">Companies & Licensed Agencies</h3>
              <p className="mt-1 text-2xl font-extrabold text-emerald-400">
                Multi-Seat SaaS
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Strict organization-level data isolation
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Up to 500 workers per job posting
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  CSV contract ledger & compliance audit logs
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Compliance & Data Protection */}
      <section id="compliance" className="mx-auto w-full max-w-[1128px] px-4 py-12">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">
              Fair Recruitment & Labour Proclamation Alignment
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Built around ILO Fair Recruitment Principles (0% worker fees) and Ethiopian Labour Proclamation No. 1156/2019. Licensed employment agencies operate under verified organization records.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">
              Proclamation No. 1321/2024 & GDPR Privacy Rights
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Includes private magic-byte verified document storage, hashed OTPs, session revocation across devices, one-click JSON data export, and account anonymization.
            </p>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 text-xs text-slate-500">
        <div className="mx-auto flex max-w-[1128px] flex-wrap items-center justify-between gap-4 px-4">
          <p className="font-semibold text-slate-700">
            AmanWork © 2026 — {g.sub}
          </p>
          <div className="flex gap-5 font-medium">
            <Link href="/terms" className="hover:text-emerald-700">
              Terms of Service
            </Link>
            <Link href="/privacy" className="hover:text-emerald-700">
              Privacy Policy
            </Link>
            <Link href="/auth" className="hover:text-emerald-700">
              Sign in / Join
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
