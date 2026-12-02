"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Home,
  Tractor,
  HardHat,
  Briefcase,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";

type Mode = "login" | "register";
type RoleOption = "HOUSEHOLD" | "INVESTOR_FARMER" | "WORKER" | "BROKER";

const roleIcons: Record<RoleOption, typeof Home> = {
  HOUSEHOLD: Home,
  INVESTOR_FARMER: Tractor,
  WORKER: HardHat,
  BROKER: Briefcase,
};

const roleKeys: RoleOption[] = [
  "HOUSEHOLD",
  "INVESTOR_FARMER",
  "WORKER",
  "BROKER",
];

export default function AuthPage() {
  const router = useRouter();
  const { t } = useLang();

  const [mode, setMode] = useState<Mode>("register");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleOption>("HOUSEHOLD");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { fullName, phone, password, role, city }
          : { phone, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-lg">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.common.backHome}
          </Link>
          <LanguageSwitcher />
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {mode === "register"
                  ? t.auth.registerTitle
                  : t.auth.loginTitle}
              </h1>
              <p className="text-xs text-slate-500">{t.auth.subtitle}</p>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`rounded-lg py-2 transition ${
                mode === "register"
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              {t.auth.registerTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`rounded-lg py-2 transition ${
                mode === "login"
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              {t.auth.loginTab}
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    {t.auth.accountType}
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {roleKeys.map((rKey) => {
                      const Icon = roleIcons[rKey];
                      const active = role === rKey;
                      const info = t.auth.roles[rKey];
                      return (
                        <button
                          key={rKey}
                          type="button"
                          onClick={() => setRole(rKey)}
                          className={`rounded-xl border p-3 text-left transition ${
                            active
                              ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
                              : "border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <Icon
                            className={`mb-1.5 h-5 w-5 ${
                              active ? "text-emerald-700" : "text-slate-500"
                            }`}
                          />
                          <div className="text-xs font-bold text-slate-900">
                            {info.label}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {info.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    {t.auth.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Abebe Kebede"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    {t.auth.city}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Addis Ababa / Mekelle / Adama"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                {t.auth.phone}
              </label>
              <input
                type="tel"
                required
                placeholder="e.g., 0911223344"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                {t.auth.password}
              </label>
              <input
                type="password"
                required
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "register" ? t.auth.createBtn : t.auth.signInBtn}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}