"use client";

import { useState } from "react";
import Link from "next/link";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import {
  ShieldCheck,
  Lock,
  Star,
  CheckCircle2,
  Tractor,
  Home as HomeIcon,
  ArrowRight,
  Calculator,
  BadgeCheck,
  Users,
  Briefcase,
  LogOut,
  FileCheck,
  Shield,
  Building2,
} from "lucide-react";

interface UserSummary {
  fullName: string;
  role: string;
  isVerified: boolean;
}

export default function LoggedInHome({ user }: { user: UserSummary }) {
  const { lang } = useLang();
  const [wage, setWage] = useState<number>(3000);
  const [workersCount, setWorkersCount] = useState<number>(1);
  const [currency, setCurrency] = useState<string>("ETB");

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/");
  }

  const baseTotal = (wage || 0) * (workersCount || 1);
  const commissionFee = Math.round(baseTotal * 0.1);
  const escrowTotal = baseTotal + commissionFee;

  const isAdmin = user.role === "ADMIN";
  const isWorker = user.role === "WORKER";
  const isAm = lang === "am";
  const isTi = lang === "ti";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="font-bold text-slate-900">AmanWork</span>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
            >
              Dashboard
            </Link>
            {!isAdmin && (
              <>
                {!isWorker && (
                  <Link
                    href="/company"
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
                  >
                    <Building2 className="h-3.5 w-3.5 text-emerald-700" />
                    Company SaaS
                  </Link>
                )}
                <Link
                  href="/workers"
                  className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
                >
                  {isWorker ? "My Profile" : "Workers"}
                </Link>
                <Link
                  href="/jobs"
                  className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
                >
                  Jobs & Contracts
                </Link>
                <Link
                  href="/verify"
                  className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
                >
                  Verify ID
                </Link>
              </>
            )}
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-white hover:bg-slate-800"
              >
                <Shield className="h-3.5 w-3.5 text-emerald-400" />
                Admin Control Panel
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 py-14 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
              <BadgeCheck className="h-4 w-4" />
              {user.role.replace("_", " ")} •{" "}
              {user.isVerified ? "Verified Account" : "Verification Pending"}
            </div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">
              {isAm
                ? `እንኳን ደህና መጡ፣ ${user.fullName}`
                : isTi
                ? `እንቋዕ ብደሓን መጻእኩም፣ ${user.fullName}`
                : `Welcome back, ${user.fullName}`}
            </h1>
            <p className="mt-3 text-sm text-slate-300 sm:text-base">
              {isAdmin
                ? "Review ID & company verifications, resolve contract disputes, moderate job listings, and audit payment flows."
                : isWorker
                ? "Publish your verified profile, apply to approved jobs, accept digital contracts, and receive 100% of your agreed wage."
                : "Search verified talent, manage company-isolated recruitment, lock digital contracts, and export CSV reports."}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              {isAdmin ? (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <Shield className="h-4 w-4" />
                  Open Admin Governance Panel
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  {!isWorker && (
                    <Link
                      href="/company"
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <Building2 className="h-4 w-4" />
                      Company Workspace
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                  <Link
                    href="/workers"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-xs font-bold text-white hover:bg-slate-700"
                  >
                    <Users className="h-4 w-4" />
                    {isWorker ? "Update My Profile" : "Find Verified Workers"}
                  </Link>
                  <Link
                    href="/jobs"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-xs font-bold text-white hover:bg-slate-700"
                  >
                    <Briefcase className="h-4 w-4" />
                    Jobs, Applications & Contracts
                  </Link>
                  <Link
                    href="/verify"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-xs font-bold text-white hover:bg-slate-700"
                  >
                    <FileCheck className="h-4 w-4" />
                    Verify Identity
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <HomeIcon className="mb-3 h-8 w-8 text-blue-600" />
            <h2 className="text-lg font-bold">Households & Private Employers</h2>
            <p className="mt-1 text-sm text-slate-600">
              Hire ID- and guarantor-verified housekeepers, nannies, cooks, and drivers with signed digital terms.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Tractor className="mb-3 h-8 w-8 text-amber-600" />
            <h2 className="text-lg font-bold">
              Companies, Farms & Licensed Agencies
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Operate isolated organization workspaces, recruit up to 500 workers per job, and export audit-ready CSV ledgers.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white py-12">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 p-5">
            <ShieldCheck className="mb-2 h-7 w-7 text-emerald-600" />
            <h3 className="font-bold">ID & Guarantor Verified</h3>
            <p className="mt-1 text-xs text-slate-600">
              Private document review with magic-byte checks and guarantor tracking.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-5">
            <Lock className="mb-2 h-7 w-7 text-emerald-600" />
            <h3 className="font-bold">Protected Escrow Flow</h3>
            <p className="mt-1 text-xs text-slate-600">
              Chapa checkout (ETB/USD) and verified bank/Telebirr references with dispute protection.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-5">
            <CheckCircle2 className="mb-2 h-7 w-7 text-emerald-600" />
            <h3 className="font-bold">10% Employer-Paid Fee</h3>
            <p className="mt-1 text-xs text-slate-600">
              Zero recruitment deductions from workers—100% wage transparency.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-5">
            <Star className="mb-2 h-7 w-7 text-emerald-600" />
            <h3 className="font-bold">Verified Ratings</h3>
            <p className="mt-1 text-xs text-slate-600">
              Mutual 1–5 star ratings unlocked only after contract completion.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <Calculator className="h-6 w-6 text-emerald-700" />
            <h2 className="text-lg font-bold">
              Multi-Currency 10% Commission & Escrow Calculator
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {SUPPORTED_CURRENCIES.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.code} ({cur.name})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Agreed Wage ({currency})
              </label>
              <input
                type="number"
                min={1}
                value={wage}
                onChange={(e) => setWage(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Number of Workers
              </label>
              <input
                type="number"
                min={1}
                value={workersCount}
                onChange={(e) => setWorkersCount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="mt-4 grid gap-3 rounded-2xl bg-slate-900 p-4 text-white sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-400">Workers Wage (100%)</p>
              <p className="text-lg font-bold">
                {baseTotal.toLocaleString()} {currency}
              </p>
            </div>
            <div>
              <p className="text-xs text-emerald-300">Employer Fee (10%)</p>
              <p className="text-lg font-bold text-emerald-400">
                {commissionFee.toLocaleString()} {currency}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Total Escrow</p>
              <p className="text-lg font-bold">
                {escrowTotal.toLocaleString()} {currency}
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-6 text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
          <p>© 2026 AmanWork — International Workforce Recruitment & SaaS</p>
          <div className="flex gap-5 font-medium">
            <Link href="/terms" className="hover:text-emerald-700">
              Terms of Service
            </Link>
            <Link href="/privacy" className="hover:text-emerald-700">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
