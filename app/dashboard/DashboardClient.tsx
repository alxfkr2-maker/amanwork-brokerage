"use client";

import { useEffect, useState } from "react";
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
  UserCheck,
  Wallet,
  Home,
  Building2,
  Bell,
  Download,
  Trash2,
  LogOut,
  FileSpreadsheet,
} from "lucide-react";

interface UserInfo {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  role: string;
  city: string | null;
  country?: string;
  preferredCurrency?: string;
  isVerified: boolean;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export default function DashboardClient({ user }: { user: UserInfo }) {
  const { t } = useLang();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [privacyMsg, setPrivacyMsg] = useState("");
  const [privacyErr, setPrivacyErr] = useState("");

  const isAdmin = user.role === "ADMIN";
  const isWorker = user.role === "WORKER";
  const isEmployer =
    user.role === "HOUSEHOLD" ||
    user.role === "INVESTOR_FARMER" ||
    user.role === "COMPANY" ||
    user.role === "BROKER";

  useEffect(() => {
    let cancelled = false;
    async function loadNotifs() {
      const res = await fetch("/api/notifications");
      if (!cancelled && res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    }
    loadNotifs();
    return () => {
      cancelled = true;
    };
  }, []);

  async function markAllRead() {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    }
  }

  async function handleLogoutAll() {
    const res = await fetch("/api/auth/logout-all", { method: "POST" });
    if (res.ok) {
      window.location.assign("/");
    }
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setPrivacyErr("");
    setPrivacyMsg("");
    const res = await fetch("/api/privacy/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: deletePassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPrivacyErr(data.error || "Could not delete account.");
      return;
    }
    setPrivacyMsg(data.message || "Account anonymized.");
    setTimeout(() => window.location.assign("/"), 1500);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 font-bold text-slate-900"
            >
              <ShieldCheck className="h-6 w-6 text-emerald-600" />
              <span>{t.dashboard.title}</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Home className="h-3.5 w-3.5" />
              Overview
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {/* Role Profile Summary */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-block rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
                {user.role.replace("_", " ")} PORTAL
              </span>
              <h1 className="mt-2 text-2xl font-bold text-slate-900">
                {t.dashboard.welcome}, {user.fullName}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {t.dashboard.phoneLabel}: {user.phone}
                {user.city ? ` • ${user.city}` : ""}
                {user.country ? ` (${user.country})` : ""}
                {user.preferredCurrency ? ` • ${user.preferredCurrency}` : ""}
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

        {/* ADMIN WORKSPACE */}
        {isAdmin && (
          <div className="mb-6 grid gap-4 sm:grid-cols-2">
            <Link
              href="/admin"
              className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white shadow-sm transition hover:bg-slate-800 sm:col-span-2"
            >
              <Shield className="mb-3 h-8 w-8 text-emerald-400" />
              <h2 className="text-lg font-bold">{t.dashboard.adminTitle}</h2>
              <p className="mt-1 text-sm text-slate-300">
                Verify IDs & companies, resolve disputes, moderate jobs, confirm payments & review audit logs.
              </p>
            </Link>
          </div>
        )}

        {/* WORKER WORKSPACE */}
        {isWorker && (
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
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
              <UserCheck className="mb-3 h-7 w-7 text-blue-600" />
              <h2 className="font-bold text-slate-900">My Worker Profile</h2>
              <p className="mt-1 text-xs text-slate-500">
                Update skills, experience, currency, and expected wage.
              </p>
            </Link>

            <Link
              href="/jobs"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-400"
            >
              <Briefcase className="mb-3 h-7 w-7 text-amber-600" />
              <h2 className="font-bold text-slate-900">
                Jobs, Applications & Contracts
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Apply to approved jobs, sign contract offers, and rate employers.
              </p>
            </Link>
          </div>
        )}

        {/* EMPLOYER / COMPANY / BROKER WORKSPACE */}
        {isEmployer && (
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Link
              href="/company"
              className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm transition hover:border-emerald-500"
            >
              <Building2 className="mb-3 h-7 w-7 text-emerald-700" />
              <h2 className="font-bold text-slate-900">Company SaaS</h2>
              <p className="mt-1 text-xs text-slate-600">
                Manage organization license, team seats, and isolated reports.
              </p>
            </Link>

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
                Search verified workers worldwide by skill and currency.
              </p>
            </Link>

            <Link
              href="/jobs?tab=post"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-400"
            >
              <Briefcase className="mb-3 h-7 w-7 text-amber-600" />
              <h2 className="font-bold text-slate-900">Post Bulk / Single Job</h2>
              <p className="mt-1 text-xs text-slate-500">
                Hire 1 to 500 workers and review shortlisted applicants.
              </p>
            </Link>

            <Link
              href="/jobs?tab=contracts"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-400"
            >
              <Wallet className="mb-3 h-7 w-7 text-emerald-700" />
              <h2 className="font-bold text-slate-900">Contracts & Escrow</h2>
              <p className="mt-1 text-xs text-slate-500">
                Manage digital offers, Chapa/Telebirr Escrow & disputes.
              </p>
            </Link>
          </div>
        )}

        {/* Notifications & Reports */}
        <div className="mb-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Bell className="h-5 w-5 text-emerald-600" />
                Notifications ({unreadCount} unread)
              </h2>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-xs font-bold text-emerald-700 hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500">
                No notifications yet. Activity alerts appear here automatically.
              </p>
            ) : (
              <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3 text-xs ${
                      n.isRead
                        ? "border-slate-100 bg-slate-50 text-slate-600"
                        : "border-emerald-200 bg-emerald-50 text-slate-900"
                    }`}
                  >
                    <p className="font-bold">{n.title}</p>
                    <p className="mt-0.5">{n.message}</p>
                    {n.link && (
                      <Link
                        href={n.link}
                        className="mt-1 inline-block font-semibold text-emerald-700 hover:underline"
                      >
                        Open →
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Privacy, Security & Export Controls */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-2 text-base font-bold text-slate-900">
              Data Privacy, Security & Reports
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              Aligned with Ethiopian Personal Data Protection Proclamation No. 1321/2024 and GDPR rights.
            </p>

            {privacyErr && (
              <div className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                {privacyErr}
              </div>
            )}
            {privacyMsg && (
              <div className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {privacyMsg}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              <a
                href="/api/reports/export"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                Export Contracts CSV
              </a>
              <a
                href="/api/privacy/export"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
              >
                <Download className="h-4 w-4 text-blue-600" />
                Download My Data (JSON)
              </a>
              <button
                onClick={handleLogoutAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-amber-50"
              >
                <LogOut className="h-4 w-4 text-amber-600" />
                Sign Out All Devices
              </button>
              <button
                onClick={() => setDeleteOpen(!deleteOpen)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-4 w-4" />
                Delete My Account
              </button>
            </div>

            {deleteOpen && (
              <form
                onSubmit={handleDeleteAccount}
                className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs"
              >
                <p className="mb-2 font-semibold text-red-900">
                  Confirm account deletion & PII anonymization (ID photos will be permanently deleted; past financial logs stay anonymized per tax law):
                </p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    required
                    placeholder="Enter current password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    className="flex-1 rounded-lg border border-red-300 bg-white px-3 py-1.5"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white hover:bg-red-700"
                  >
                    Confirm Delete
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
