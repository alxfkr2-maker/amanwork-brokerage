"use client";

import Link from "next/link";
import LogoutButton from "./LogoutButton";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";
import {
  ShieldCheck,
  BadgeCheck,
  AlertTriangle,
  Users,
  Briefcase,
  FileCheck,
  Shield,
} from "lucide-react";

interface UserInfo {
  id: string;
  fullName: string;
  phone: string;
  role: string;
  city: string | null;
  isVerified: boolean;
}

export default function DashboardClient({ user }: { user: UserInfo }) {
  const { t } = useLang();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-slate-900"
          >
            <ShieldCheck className="h-6 w-6 text-emerald-600" />
            <span>{t.dashboard.title}</span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                {user.role.replace("_", " ")}
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                {t.dashboard.welcome}, {user.fullName}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {t.dashboard.phoneLabel}: {user.phone}{" "}
                {user.city ? `• ${user.city}` : ""}
              </p>
            </div>

            {user.isVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
                <BadgeCheck className="h-4 w-4" />
                {t.common.verified}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-800">
                <AlertTriangle className="h-4 w-4" />
                {t.common.pending}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Link
            href="/verify"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-400"
          >
            <FileCheck className="mb-3 h-7 w-7 text-emerald-600" />
            <h2 className="font-bold text-slate-900">
              {t.dashboard.verifyTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {t.dashboard.verifyDesc}
            </p>
          </Link>

          <Link
            href="/workers"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-400"
          >
            <Users className="mb-3 h-7 w-7 text-blue-600" />
            <h2 className="font-bold text-slate-900">
              {t.dashboard.workersTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {t.dashboard.workersDesc}
            </p>
          </Link>

          <Link
            href="/jobs"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-400"
          >
            <Briefcase className="mb-3 h-7 w-7 text-amber-600" />
            <h2 className="font-bold text-slate-900">
              {t.dashboard.jobsTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {t.dashboard.jobsDesc}
            </p>
          </Link>

          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="rounded-2xl border border-slate-800 bg-slate-900 p-5 text-white shadow-sm transition hover:bg-slate-800 sm:col-span-3"
            >
              <Shield className="mb-2 h-7 w-7 text-emerald-400" />
              <h2 className="font-bold">{t.dashboard.adminTitle}</h2>
              <p className="mt-1 text-xs text-slate-300">
                {t.dashboard.adminDesc}
              </p>
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}