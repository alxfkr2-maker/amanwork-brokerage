"use client";

import Link from "next/link";
import { ShieldCheck, Globe2, Lock, BadgeCheck, Users } from "lucide-react";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";
import AuthBox from "@/components/AuthBox";

const gateText = {
  en: {
    brand: "AmanWork",
    sub: "Global Verified Workforce & Labor Brokerage",
    badge: "Enterprise Security • Global Phone & Dual OTP",
    title: "Sign in to access the Verified Workforce Marketplace.",
    desc: "Connect with ID-verified domestic workers, farm & daily laborers, and licensed brokers—protected by 10% standardized fees and Escrow.",
    f1: "Identity & Guarantor Verified",
    f2: "10% Fixed Fee & Escrow Protection",
    f3: "Valid for Any Country Worldwide",
  },
  am: {
    brand: "አማንዎርክ (AmanWork)",
    sub: "ዓለም አቀፍ የተረጋገጠ የሰራተኛ ማገናኛ",
    badge: "ከፍተኛ ደህንነት • ዓለም አቀፍ ስልክ እና OTP",
    title: "ወደ ተረጋገጠው የሰራተኛ ገበያ ለመግባት ይግቡ ወይም ይመዝገቡ።",
    desc: "መታወቂያና ዋስትና ካላቸው ሰራተኞች እና ደላሎች ጋር በ10% ቋሚ ኮሚሽን እና በEscrow ጥበቃ ይገበያዩ።",
    f1: "በመታወቂያና ዋስትና የተረጋገጠ",
    f2: "ቋሚ 10% ኮሚሽን እና Escrow",
    f3: "ለማንኛውም ሀገር ስልክ የሚሰራ",
  },
  ti: {
    brand: "ኣማንዎርክ (AmanWork)",
    sub: "ዓለምለኻዊ ዝተረጋገጸ መራኸቢ ሰራሕተኛታት",
    badge: "ልዑል ውሕስነት • ዓለምለኻዊ ስልክን OTPን",
    title: "ናብቲ ዝተረጋገጸ ዕዳጋ ሰራሕተኛታት ንምእታው Login ወይ Register ግበሩ።",
    desc: "ምስ መንነትን ውሕስናን ዘለዎም ሰራሕተኛታትን ደለልትን ብ10% ቀዋሚ ኮሚሽንን ብEscrow ውሕስናን ተራኸቡ።",
    f1: "ብመንነትን ውሕስናን ዝተረጋገጸ",
    f2: "ቀዋሚ 10% ኮሚሽንን Escrowን",
    f3: "ንዝኾነ ሃገር ዓለም ዝሰርሕ",
  },
};

export default function AuthGate() {
  const { lang } = useLang();
  const g = gateText[lang];

  return (
    <div className="flex min-h-screen flex-col justify-between bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white">
      {/* Minimal Gate Header */}
      <header className="border-b border-white/10 bg-slate-950/40 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">{g.brand}</span>
              <p className="hidden text-xs text-slate-400 sm:block">{g.sub}</p>
            </div>
          </div>

          <div className="text-slate-900">
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      {/* Center International Sign In / Sign Up Portal */}
      <main className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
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

          <div className="mt-8 grid gap-3 text-xs text-slate-300 sm:grid-cols-3">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
              <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-400" />
              <span>{g.f1}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
              <Lock className="h-5 w-5 shrink-0 text-emerald-400" />
              <span>{g.f2}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
              <Users className="h-5 w-5 shrink-0 text-emerald-400" />
              <span>{g.f3}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <AuthBox />
        </div>
      </main>

      {/* Clean Legal Footer */}
      <footer className="border-t border-white/10 py-5 text-xs text-slate-400">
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