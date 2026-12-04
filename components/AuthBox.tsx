"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Home,
  Tractor,
  HardHat,
  Briefcase,
  Loader2,
  Mail,
  Smartphone,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { COUNTRIES, COUNTRY_CODES } from "@/lib/phone";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";

export type AuthMode = "login" | "register" | "reset";
type OtpChannel = "EMAIL" | "SMS";
type RoleOption =
  | "HOUSEHOLD"
  | "INVESTOR_FARMER"
  | "COMPANY"
  | "WORKER"
  | "BROKER";

const roleItems: { key: RoleOption; label: string; icon: typeof Home }[] = [
  { key: "COMPANY", label: "Company / Org", icon: Building2 },
  { key: "HOUSEHOLD", label: "Household", icon: Home },
  { key: "INVESTOR_FARMER", label: "Farm / Investor", icon: Tractor },
  { key: "WORKER", label: "Worker", icon: HardHat },
  { key: "BROKER", label: "Agency / Broker", icon: Briefcase },
];

export default function AuthBox({
  externalMode,
  externalRole,
  onModeChange,
  onRoleChange,
}: {
  externalMode?: AuthMode;
  externalRole?: RoleOption;
  onModeChange?: (mode: AuthMode) => void;
  onRoleChange?: (role: RoleOption) => void;
}) {
  const { t } = useLang();

  const [internalMode, setInternalMode] = useState<AuthMode>("login");
  const [otpChannel, setOtpChannel] = useState<OtpChannel>("EMAIL");
  const [countryCode, setCountryCode] = useState("+251");
  const [customCode, setCustomCode] = useState("+");
  const [country, setCountry] = useState("ET");
  const [preferredCurrency, setPreferredCurrency] = useState("ETB");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [internalRole, setInternalRole] = useState<RoleOption>("COMPANY");

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);

  const mode = externalMode ?? internalMode;
  const role = externalRole ?? internalRole;

  function setRole(nextRole: RoleOption) {
    setInternalRole(nextRole);
    onRoleChange?.(nextRole);
  }

  function switchMode(next: AuthMode) {
    setInternalMode(next);
    setError("");
    setInfo("");
    setDemoOtp("");
    onModeChange?.(next);
  }

  const activeCountryCode =
    countryCode === "OTHER" ? customCode : countryCode;

  function handleCountryCodeChange(newCode: string) {
    setCountryCode(newCode);
    const match = COUNTRY_CODES.find((c) => c.code === newCode);
    if (match) {
      setCountry(match.iso);
      setPreferredCurrency(match.defaultCurrency);
    }
  }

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
          `Development ${otpChannel} Mode: Enter the 6-digit verification code below.`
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
        switchMode("login");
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
              country,
              preferredCurrency,
              email,
              password,
              role,
              city,
              otpCode,
              otpChannel,
              consentGiven,
              companyName: role === "COMPANY" ? companyName : undefined,
              registrationNumber:
                role === "COMPANY" ? registrationNumber : undefined,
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

      if (data.user?.role === "ADMIN") {
        window.location.assign("/admin");
      } else if (data.user?.role === "COMPANY") {
        window.location.assign("/company");
      } else {
        window.location.assign("/dashboard");
      }
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[420px] text-slate-900">
      {mode !== "login" && (
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            {mode === "register"
              ? t.auth.registerTitle
              : "Reset Password via OTP"}
          </h2>
          <button
            type="button"
            onClick={() => switchMode("login")}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Back to Sign in
          </button>
        </div>
      )}

      {error && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {info && (
        <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
          {info}
        </div>
      )}

      {demoOtp && (
        <div className="mb-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-center text-xs text-blue-900">
          Dev OTP:{" "}
          <strong className="text-base tracking-widest">{demoOtp}</strong>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "register" && (
          <>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {t.auth.accountType}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {roleItems.map((item) => {
                  const Icon = item.icon;
                  const active = role === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setRole(item.key)}
                      className={`rounded-lg border p-2 text-left transition ${
                        active
                          ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
                          : "border-slate-300 bg-white hover:border-slate-500"
                      }`}
                    >
                      <Icon
                        className={`mb-1 h-4 w-4 ${
                          active ? "text-emerald-700" : "text-slate-500"
                        }`}
                      />
                      <div className="text-[11px] font-semibold leading-tight text-slate-900">
                        {item.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {role === "COMPANY" && (
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Company / Agency Legal Name"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded border border-slate-500 bg-white px-3 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                />
                <input
                  type="text"
                  placeholder="Business Reg / License No."
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  className="w-full rounded border border-slate-500 bg-white px-3 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                />
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder={t.auth.fullName}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded border border-slate-500 bg-white px-3 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
              />
              <input
                type="text"
                placeholder={t.auth.city}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded border border-slate-500 bg-white px-3 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded border border-slate-500 bg-white px-3 py-2.5 text-xs"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value)}
                className="w-full rounded border border-slate-500 bg-white px-3 py-2.5 text-xs"
              >
                {SUPPORTED_CURRENCIES.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.code} — {cur.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {(mode === "register" || mode === "reset") && (
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setOtpChannel("EMAIL");
                setDemoOtp("");
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 ${
                otpChannel === "EMAIL"
                  ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                  : "border-slate-300 text-slate-600"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              Email OTP
            </button>
            <button
              type="button"
              onClick={() => {
                setOtpChannel("SMS");
                setDemoOtp("");
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 ${
                otpChannel === "SMS"
                  ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                  : "border-slate-300 text-slate-600"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              SMS OTP
            </button>
          </div>
        )}

        {(mode !== "reset" || otpChannel === "SMS") && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              {mode === "login" ? "Email or phone" : `${t.auth.phone} (Global)`}
            </label>
            <div className="flex gap-1.5">
              {mode !== "login" && (
                <select
                  value={countryCode}
                  onChange={(e) => handleCountryCodeChange(e.target.value)}
                  className="w-32 rounded border border-slate-500 bg-white px-2 py-2.5 text-xs"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                  <option value="OTHER">Other (+...)</option>
                </select>
              )}

              {mode !== "login" && countryCode === "OTHER" && (
                <input
                  type="text"
                  placeholder="+86"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value)}
                  className="w-16 rounded border border-slate-500 px-2 py-2.5 text-xs"
                />
              )}

              <input
                type={mode === "login" ? "text" : "tel"}
                required
                placeholder={
                  mode === "login"
                    ? "Email or phone (+251...)"
                    : "911223344"
                }
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="min-w-0 flex-1 rounded border border-slate-500 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
              />

              {(mode === "register" || mode === "reset") &&
                otpChannel === "SMS" && (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={sendingOtp}
                    className="rounded border border-slate-900 bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {sendingOtp ? "..." : "Send OTP"}
                  </button>
                )}
            </div>
          </div>
        )}

        {(mode === "register" ||
          (mode === "reset" && otpChannel === "EMAIL")) && (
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
              className="min-w-0 flex-1 rounded border border-slate-500 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
            {otpChannel === "EMAIL" && (
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="rounded border border-slate-900 bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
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
            className="w-full rounded border border-slate-500 bg-white px-3.5 py-2.5 text-sm tracking-widest focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
          />
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            {mode === "reset"
              ? "New Password (min 8 chars)"
              : mode === "register"
              ? "Password (8+ characters)"
              : t.auth.password}
          </label>
          <div className="relative flex items-center">
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={mode === "login" ? 1 : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border border-slate-500 bg-white py-2.5 pl-3.5 pr-16 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {mode === "login" && (
          <div>
            <button
              type="button"
              onClick={() => switchMode("reset")}
              className="text-sm font-semibold text-emerald-700 hover:underline"
            >
              Forgot password?
            </button>
          </div>
        )}

        {mode === "register" && (
          <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600">
            <input
              type="checkbox"
              required
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 accent-emerald-700"
            />
            <span>
              I agree to the{" "}
              <Link
                href="/terms"
                className="font-semibold text-emerald-700 underline"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="font-semibold text-emerald-700 underline"
              >
                Privacy Policy
              </Link>
              , and consent to identity verification processing.
            </span>
          </label>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "register"
            ? "Agree & Join"
            : mode === "reset"
            ? "Update Password"
            : t.auth.signInBtn}
        </button>

        {mode === "login" && (
          <>
            <p className="text-center text-[11px] leading-relaxed text-slate-500">
              By clicking Sign in, you agree to AmanWork&apos;s{" "}
              <Link href="/terms" className="font-medium text-emerald-700 hover:underline">
                User Agreement
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-medium text-emerald-700 hover:underline">
                Privacy Policy
              </Link>
              .
            </p>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-300" />
              <span className="mx-3 shrink text-xs text-slate-500">or</span>
              <div className="flex-grow border-t border-slate-300" />
            </div>

            <button
              type="button"
              onClick={() => switchMode("register")}
              className="w-full rounded-full border border-slate-700 bg-white py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
            >
              New to AmanWork? Join now
            </button>
          </>
        )}
      </form>
    </div>
  );
}
