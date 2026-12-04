"use client";

import Link from "next/link";
import {
  ShieldCheck,
  Globe2,
  Lock,
  BadgeCheck,
  Users,
  Building2,
  CheckCircle2,
  Scale,
  FileCheck2,
  Sparkles,
} from "lucide-react";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";
import AuthBox from "@/components/AuthBox";

const gateText = {
  en: {
    brand: "AmanWork",
    sub: "International Workforce Recruitment & Multi-Company SaaS",
    badge: "Multi-Company SaaS • Global Phone & Dual OTP • 10% Employer Fee",
    title: "Hire Verified Workforce Across Borders with Digital Agreements.",
    desc: "Built for companies, licensed recruitment agencies, farms, and households. Verify worker IDs & guarantors, manage multi-applicant hiring pipelines, and settle contracts transparently with zero worker fees.",
    f1: "ID, License & Guarantor Verified",
    f2: "Employer-Paid 10% Fee (0% Worker Fee)",
    f3: "Multi-Company Isolation & CSV Reports",
  },
  am: {
    brand: "አማንዎርክ (AmanWork)",
    sub: "ዓለም አቀፍ የተረጋገጠ የሰራተኛ ማገናኛ እና የድርጅት SaaS",
    badge: "ለድርጅቶች እና ቤተሰቦች • ዓለም አቀፍ ስልክ እና OTP",
    title: "መታወቂያ እና ዋስትና ያላቸው ሰራተኞችን በዲጂታል ውል ይቅጠሩ።",
    desc: "ለድርጅቶች፣ ህጋዊ የቅጥር ኤጀንሲዎች፣ ባለሃብቶች እና ቤተሰቦች የተዘጋጀ። ከሰራተኞች ምንም ክፍያ ሳይቀነስ በ10% ግልጽ የአሰሪ ኮሚሽን ይሰራል።",
    f1: "በመታወቂያ፣ ፈቃድ እና ዋስትና የተረጋገጠ",
    f2: "10% የአሰሪ ክፍያ (ለሰራተኛ 0% ቅናሽ)",
    f3: "ለብዙ ድርጅቶች የተለየ ዳታ እና ሪፖርት",
  },
  ti: {
    brand: "ኣማንዎርክ (AmanWork)",
    sub: "ዓለምለኻዊ ዝተረጋገጸ መራኸቢ ሰራሕተኛታትን ናይ ትካላት SaaSን",
    badge: "ንትካላትን ስድራቤታትን • ዓለምለኻዊ ስልክን OTPን",
    title: "መንነትን ውሕስናን ዘለዎም ሰራሕተኛታት ብዲጂታል ውዕል ቁጸሩ።",
    desc: "ንትካላት፣ ሕጋዊ ኤጀንሲታት፣ ሓረስቶትን ስድራቤታትን ዝተዳለወ። ካብ ሰራሕተኛታት 0% ክፍሊት ብምግባር ብ10% ግሉጽ ኮሚሽን ኣስራሒ ይሰርሕ።",
    f1: "ብመንነት፣ ፍቓድን ውሕስናን ዝተረጋገጸ",
    f2: "10% ክፍሊት ኣስራሒ (ንሰራሕተኛ 0%)",
    f3: "ብትካል ዝተፈለየ ዳታን ሪፖርትን",
  },
};

export default function AuthGate() {
  const { lang } = useLang();
  const g = gateText[lang];

  return (
    <div className="flex min-h-screen flex-col justify-between bg-slate-50 text-slate-900">
      {/* Commercial Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">{g.brand}</span>
              <p className="hidden text-xs text-slate-400 sm:block">{g.sub}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <nav className="hidden items-center gap-5 text-xs font-semibold text-slate-300 md:flex">
              <a href="#how-it-works" className="hover:text-white">
                How It Works
              </a>
              <a href="#pricing" className="hover:text-white">
                Pricing
              </a>
              <a href="#compliance" className="hover:text-white">
                Trust & Compliance
              </a>
            </nav>
            <div className="text-slate-900">
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      </header>

      {/* Hero + Auth Portal */}
      <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 py-12 text-white">
        <div className="mx-auto grid w-full max-w-6xl items-start gap-10 px-4 lg:grid-cols-12">
          <div className="pt-4 lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300">
              <Globe2 className="h-4 w-4" />
              <span>{g.badge}</span>
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {g.title}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
              {g.desc}
            </p>

            <div className="mt-8 grid gap-3 text-xs text-slate-200 sm:grid-cols-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
                <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-400" />
                <span>{g.f1}</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
                <Lock className="h-5 w-5 shrink-0 text-emerald-400" />
                <span>{g.f2}</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
                <Building2 className="h-5 w-5 shrink-0 text-emerald-400" />
                <span>{g.f3}</span>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-xs">
              <div>
                <p className="text-xl font-extrabold text-emerald-400">0%</p>
                <p className="text-slate-400">Worker Fee (ILO Fair Recruitment)</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-white">7 Currencies</p>
                <p className="text-slate-400">ETB, USD, EUR, GBP, AED, SAR, KES</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-white">100%</p>
                <p className="text-slate-400">Org-Isolated Enterprise Data</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <AuthBox />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto w-full max-w-6xl px-4 py-14">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-extrabold text-slate-900">
            How AmanWork Works
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            End-to-end verified hiring for companies, licensed agencies, and households.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-800">
              1
            </span>
            <h3 className="mt-3 font-bold text-slate-900">
              Verify Identity & Company License
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Workers submit National/Kebele ID or Passport plus guarantor details. Companies & agencies submit business registration and labor licenses for approval.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-800">
              2
            </span>
            <h3 className="mt-3 font-bold text-slate-900">
              Shortlist & Lock Digital Contract
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Post moderated jobs (1 to 500 workers), shortlist applicants, and send a digital contract offer. Both parties accept immutable wage & scope terms before funding.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-800">
              3
            </span>
            <h3 className="mt-3 font-bold text-slate-900">
              Verified Payment, Release & Disputes
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Payments are processed via Chapa (ETB/USD) or admin-verified bank/Telebirr references, with arrival confirmation, dispute resolution, and CSV accounting exports.
            </p>
          </div>
        </div>
      </section>

      {/* Transparent Commercial Pricing */}
      <section id="pricing" className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-extrabold text-slate-900">
              Transparent Commercial Pricing
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Workers always pay 0% recruitment fee. Employers & companies choose pay-per-hire or Enterprise SaaS.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <Users className="mb-3 h-7 w-7 text-emerald-600" />
              <h3 className="font-bold text-slate-900">Workers & Job Seekers</h3>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                Free (0% Fee)
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  100% of agreed wage guaranteed
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Verified badge & rating history
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Digital contract & dispute protection
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border-2 border-emerald-600 bg-white p-6 shadow-md">
              <Sparkles className="mb-3 h-7 w-7 text-emerald-600" />
              <h3 className="font-bold text-slate-900">
                Pay-Per-Hire (Households & Farms)
              </h3>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                10% Employer Fee
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Only paid when hiring via contract
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Chapa, Telebirr & bank verification
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Pre-arrival cancellation protection
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white">
              <Building2 className="mb-3 h-7 w-7 text-emerald-400" />
              <h3 className="font-bold">Enterprise & Agency SaaS</h3>
              <p className="mt-1 text-2xl font-extrabold text-emerald-400">
                Custom / Multi-Seat
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Strict organization-level data isolation
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Bulk hiring (up to 500 workers/job)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  CSV contract ledger & audit trail
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Compliance */}
      <section id="compliance" className="mx-auto w-full max-w-6xl px-4 py-12">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-6">
            <Scale className="h-8 w-8 shrink-0 text-emerald-600" />
            <div>
              <h3 className="font-bold text-slate-900">
                Fair Recruitment & Labor Compliance
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Designed in alignment with ILO Fair Recruitment Principles (zero worker recruitment fees) and Ethiopian Labour Proclamation No. 1156/2019. Licensed employment agencies can operate with separate legal entity verification.
              </p>
            </div>
          </div>
          <div className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-6">
            <FileCheck2 className="h-8 w-8 shrink-0 text-emerald-600" />
            <div>
              <h3 className="font-bold text-slate-900">
                Data Privacy & Security Controls
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Aligned with Ethiopian Personal Data Protection Proclamation No. 1321/2024 and GDPR principles: private document validation, hashed OTPs, session revocation, audit logs, JSON data export, and account anonymization.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Legal Footer */}
      <footer className="border-t border-slate-200 bg-slate-950 py-6 text-xs text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
          <p>© 2026 AmanWork — {g.sub}</p>
          <div className="flex gap-5">
            <Link href="/terms" className="hover:text-white">
              Terms of Service
            </Link>
            <Link href="/privacy" className="hover:text-white">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
