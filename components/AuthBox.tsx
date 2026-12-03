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
  Loader2,
  KeyRound,
  Mail,
  Smartphone,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { COUNTRY_CODES } from "@/lib/phone";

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

export default function AuthBox() {
  const router = useRouter();
  const { t } = useLang();

  const [mode, setMode] = useState<Mode>("login");
  const [otpChannel, setOtpChannel] = useState<OtpChannel>("EMAIL");
  const [countryCode, setCountryCode] = useState("+251");
  const [customCode, setCustomCode] = useState("+");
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

  const activeCountryCode =
    countryCode === "OTHER" ? customCode : countryCode;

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
        body: JSON.stringify({
          target,
          countryCode: activeCountryCode,
          channel: otpChannel,
          purpose,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
      } else if (data.mode === "demo" && data.demoCode) {
        setDemoOtp(data.demoCode);
        setInfo(
          `Demo ${otpChannel} Mode: Enter the 6-digit verification code below.`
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
            countryCode: activeCountryCode,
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
              countryCode: activeCountryCode,
              email,
              password,
              role,
              city,
              otpCode,
              otpChannel,
            }
          : { phone, countryCode: activeCountryCode, password };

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
    <div className="rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
          {mode === "reset" ? (
            <KeyRound className="h-5 w-5" />
          ) : (
            <ShieldCheck className="h-5 w-5" />
          )}
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {mode === "register"
              ? t.auth.registerTitle
              : mode === "reset"
              ? "Reset Password via OTP"
              : t.auth.loginTitle}
          </h2>
          <p className="text-xs text-slate-500">{t.auth.subtitle}</p>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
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
      </div>

      {error && (
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {info && (
        <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
          {info}
        </div>
      )}

      {demoOtp && (
        <div className="mb-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-center text-xs text-blue-900">
          Demo OTP: <strong className="text-base tracking-widest">{demoOtp}</strong>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === "register" && (
          <>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {t.auth.accountType}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {roleKeys.map((rKey) => {
                  const Icon = roleIcons[rKey];
                  const active = role === rKey;
                  const infoRole = t.auth.roles[rKey];
                  return (
                    <button
                      key={rKey}
                      type="button"
                      onClick={() => setRole(rKey)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        active
                          ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <Icon
                        className={`mb-1 h-4 w-4 ${
                          active ? "text-emerald-700" : "text-slate-500"
                        }`}
                      />
                      <div className="text-[11px] font-bold text-slate-900">
                        {infoRole.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder={t.auth.fullName}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="text"
                placeholder={t.auth.city}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </>
        )}

        {(mode === "register" || mode === "reset") && (
          <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => {
                setOtpChannel("EMAIL");
                setDemoOtp("");
              }}
              className={`flex items-center justify-center gap-1 rounded-xl border py-2 ${
                otpChannel === "EMAIL"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              Email OTP (Free)
            </button>
            <button
              type="button"
              onClick={() => {
                setOtpChannel("SMS");
                setDemoOtp("");
              }}
              className={`flex items-center justify-center gap-1 rounded-xl border py-2 ${
                otpChannel === "SMS"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Global SMS OTP
            </button>
          </div>
        )}

        {(mode !== "reset" || otpChannel === "SMS") && (
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {t.auth.phone} (Any Country)
            </label>
            <div className="flex gap-1.5">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-28 rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
                <option value="OTHER">Other (+...)</option>
              </select>

              {countryCode === "OTHER" && (
                <input
                  type="text"
                  placeholder="+86"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value)}
                  className="w-16 rounded-xl border border-slate-300 px-2 py-2 text-xs"
                />
              )}

              <input
                type="tel"
                required
                placeholder="911223344"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />

              {(mode === "register" || mode === "reset") &&
                otpChannel === "SMS" && (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={sendingOtp}
                    className="rounded-xl bg-slate-900 px-3 py-2 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {sendingOtp ? "..." : "Send OTP"}
                  </button>
                )}
            </div>
          </div>
        )}

        {(mode === "register" || (mode === "reset" && otpChannel === "EMAIL")) && (
          <div className="flex gap-1.5">
            <input
              type="email"
              required={otpChannel === "EMAIL"}
              placeholder={
                otpChannel === "EMAIL"
                  ? "Email (required for Email OTP)"
                  : "Email (optional)"
              }
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
            {otpChannel === "EMAIL" && (
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="rounded-xl bg-slate-900 px-3 py-2 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {sendingOtp ? "..." : "Send OTP"}
              </button>
            )}
          </div>
        )}

        {(mode === "register" || mode === "reset") && (
          <input
            type="text"
            required
            maxLength={6}
            placeholder="Enter 6-Digit OTP Code"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tracking-widest focus:border-emerald-500 focus:outline-none"
          />
        )}

        <input
          type="password"
          required
          placeholder={
            mode === "reset" ? "New Password (min 6 chars)" : t.auth.password
          }
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
        />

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
              className="text-[11px] font-semibold text-emerald-700 hover:underline"
            >
              Forgot Password?
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "register"
            ? t.auth.createBtn
            : mode === "reset"
            ? "Update Password"
            : t.auth.signInBtn}
        </button>

        <p className="text-center text-[11px] text-slate-400">
          By continuing, you agree to our{" "}
          <Link href="/terms" className="underline hover:text-slate-600">
            Terms
          </Link>{" "}
          &{" "}
          <Link href="/privacy" className="underline hover:text-slate-600">
            Privacy Policy
          </Link>
          .
        </p>
      </form>
    </div>
  );
}