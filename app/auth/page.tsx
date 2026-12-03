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
  KeyRound,
  Mail,
  Smartphone,
} from "lucide-react";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";

type Mode = "login" | "register" | "reset";
type OtpChannel = "EMAIL" | "SMS";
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
  const [otpChannel, setOtpChannel] = useState<OtpChannel>("EMAIL");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [role, setRole] = useState<RoleOption>("HOUSEHOLD");

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSendOtp() {
    setError("");
    setInfo("");
    setDemoOtp("");

    const target = otpChannel === "EMAIL" ? email.trim() : phone.trim();
    if (!target) {
      setError(
        otpChannel === "EMAIL"
          ? "Please enter your email address first."
          : "Please enter your phone number first."
      );
      return;
    }

    setSendingOtp(true);
    try {
      const purpose = mode === "reset" ? "RESET_PASSWORD" : "REGISTER";
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, channel: otpChannel, purpose }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
      } else if (data.mode === "demo" && data.demoCode) {
        setDemoOtp(data.demoCode);
        setInfo(
          `Demo ${otpChannel} Mode (0 Birr): Enter the 6-digit OTP shown below.`
        );
      } else {
        setInfo(
          otpChannel === "EMAIL"
            ? "Verification code sent to your Email inbox!"
            : "SMS verification code sent to your phone!"
        );
      }
    } catch {
      setError("Network error while sending OTP.");
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      if (mode === "reset") {
        const target = otpChannel === "EMAIL" ? email.trim() : phone.trim();
        const res = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            target,
            channel: otpChannel,
            otpCode,
            newPassword: password,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Reset failed.");
          setLoading(false);
          return;
        }
        setInfo("Password updated! Please sign in with your new password.");
        setPassword("");
        setOtpCode("");
        setDemoOtp("");
        setMode("login");
        setLoading(false);
        return;
      }

      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? {
              fullName,
              phone,
              email,
              password,
              role,
              city,
              otpCode,
              otpChannel,
            }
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
              {mode === "reset" ? (
                <KeyRound className="h-6 w-6" />
              ) : (
                <ShieldCheck className="h-6 w-6" />
              )}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {mode === "register"
                  ? t.auth.registerTitle
                  : mode === "reset"
                  ? "Reset Password via OTP"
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
                setInfo("");
                setDemoOtp("");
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
                setInfo("");
                setDemoOtp("");
              }}
              className={`rounded-lg py-2 transition ${
                mode === "login" || mode === "reset"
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

          {info && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {info}
            </div>
          )}

          {demoOtp && (
            <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-center text-sm text-blue-900">
              Demo OTP Code:{" "}
              <strong className="text-lg tracking-widest">{demoOtp}</strong>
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
                      const infoRole = t.auth.roles[rKey];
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
                            {infoRole.label}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {infoRole.desc}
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

            {/* OTP Channel Chooser for Register & Reset */}
            {(mode === "register" || mode === "reset") && (
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Receive Verification Code Via (መረጋገጫ ኮድ መቀበያ):
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpChannel("EMAIL");
                      setDemoOtp("");
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 ${
                      otpChannel === "EMAIL"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    <Mail className="h-4 w-4" />
                    Email OTP (Free)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpChannel("SMS");
                      setDemoOtp("");
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 ${
                      otpChannel === "SMS"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    <Smartphone className="h-4 w-4" />
                    Phone SMS OTP
                  </button>
                </div>
              </div>
            )}

            {(mode !== "reset" || otpChannel === "SMS") && (
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  {t.auth.phone}
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    required
                    placeholder="e.g., 0911223344"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                  {(mode === "register" || mode === "reset") &&
                    otpChannel === "SMS" && (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={sendingOtp}
                        className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {sendingOtp ? "Sending..." : "Send SMS OTP"}
                      </button>
                    )}
                </div>
              </div>
            )}

            {(mode === "register" || (mode === "reset" && otpChannel === "EMAIL")) && (
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Email Address{" "}
                  {otpChannel === "EMAIL" ? "(Required for Email OTP)" : "(Optional)"}
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required={otpChannel === "EMAIL"}
                    placeholder="e.g., name@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                  {otpChannel === "EMAIL" && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={sendingOtp}
                      className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {sendingOtp ? "Sending..." : "Send Email OTP"}
                    </button>
                  )}
                </div>
              </div>
            )}

            {(mode === "register" || mode === "reset") && (
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  6-Digit OTP Code (የOTP ኮድ)
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="e.g., 123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm tracking-widest focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                {mode === "reset" ? "New Password" : t.auth.password}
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

            {mode === "login" && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => {
                    setMode("reset");
                    setError("");
                    setInfo("");
                    setDemoOtp("");
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Forgot Password? (Reset via Email or SMS OTP)
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "register"
                ? t.auth.createBtn
                : mode === "reset"
                ? "Update Password"
                : t.auth.signInBtn}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}