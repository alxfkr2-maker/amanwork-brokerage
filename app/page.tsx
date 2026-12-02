"use client";

import { useState } from "react";
import Link from "next/link";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";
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
} from "lucide-react";

const content = {
  en: {
    brand: "AmanWork",
    tagline: "Verified Labor & Daily Workforce Brokerage",
    heroTitle: "Hire Verified Domestic & Daily Workers Without Fraud.",
    heroDesc:
      "Connecting families, farmers, and investors directly with ID-verified workers and licensed brokers—powered by standardized 10% commission and Escrow payment protection.",
    ctaHire: "Find Workers",
    ctaPost: "Post a Job",
    ctaRegister: "Register / Login",
    badge: "ID & Guarantor Verified Platform",
    pillarsTitle: "Why AmanWork is Trusted",
    p1Title: "100% Identity & Guarantor Verified",
    p1Desc:
      "Every worker and broker submits National/Kebele ID and guarantor contacts approved by Admin before matching.",
    p2Title: "Escrow Payment Protection",
    p2Desc:
      "Your payment is safely held by the system and released only after the worker arrives and both sides confirm.",
    p3Title: "Standardized 10% Commission",
    p3Desc:
      "Zero hidden fees or price inflation. Transparent fixed commission calculated automatically before hiring.",
    p4Title: "Verified Ratings & Anti-Fake Control",
    p4Desc:
      "Every job post is moderated to stop fake listings, and both employers and workers rate each other.",
    sectorsTitle: "Who We Serve",
    s1Title: "Households & Couples",
    s1Desc:
      "Hire background-checked housekeepers, nannies, cooks, and caregivers with guaranteed safety.",
    s2Title: "Farmers & Investors",
    s2Desc:
      "Recruit organized teams of daily and seasonal agricultural/construction laborers quickly at fair wages.",
    calcTitle: "Transparent Commission & Escrow Calculator",
    calcDesc:
      "Test how our standardized 10% brokerage fee works before you hire:",
    wageLabel: "Agreed Wage (ETB)",
    workersLabel: "Number of Workers",
    totalWage: "Workers Total Wage",
    commission: "Standardized Fee (10%)",
    totalEscrow: "Total Protected in Escrow",
    footer:
      "Final Year Project — Verified Workforce & Daily Labor Brokerage Platform",
  },
  am: {
    brand: "አማንዎርክ (AmanWork)",
    tagline: "ህጋዊ የሰራተኛ እና የቀን ሰራተኛ ማገናኛ",
    heroTitle: "የተረጋገጡ የቤት እና የቀን ሰራተኞችን ከማጭበርበር ነጻ ይቅጠሩ።",
    heroDesc:
      "ባለትዳሮችን፣ አርሶ አደሮችን እና ባለሃብቶችን መታወቂያና ዋስትና ካላቸው ሰራተኞች ጋር በቀጥታ የሚያገናኝ—በ10% ቋሚ ኮሚሽን እና በEscrow የክፍያ ጥበቃ የተደገፈ ሲስተም።",
    ctaHire: "ሰራተኛ ይፈልጉ",
    ctaPost: "ስራ ይለጥፉ",
    ctaRegister: "ይመዝገቡ / ይግቡ",
    badge: "በመታወቂያና ዋስትና የተረጋገጠ",
    pillarsTitle: "ለምን አማንዎርክን ይመርጣሉ?",
    p1Title: "የማንነት እና የዋስትና ማረጋገጫ",
    p1Desc:
      "ማንኛውም ሰራተኛ እና ደላላ ከመገናኘቱ በፊት የቀበሌ/ብሔራዊ መታወቂያ እና የዋስ መረጃ በAdmin ይረጋገጣል።",
    p2Title: "የEscrow አስተማማኝ ክፍያ",
    p2Desc:
      "የሚከፍሉት ገንዘብ ሰራተኛው ስራ እስኪጀምር ድረስ በሲስተሙ ተይዞ ይቆያል፤ የገንዘብ መበላላት የለም።",
    p3Title: "ቋሚ እና ግልጽ 10% ኮሚሽን",
    p3Desc:
      "ያልተገባ የደላላ ክፍያ መጠየቅ የለም። ኮሚሽኑ አስቀድሞ በግልጽ በሲስተሙ ይሰላል።",
    p4Title: "የውሸት ማስታወቂያ ቁጥጥር እና Rating",
    p4Desc:
      "ማስታወቂያዎች በAdmin ተፈትሸው ይለቀቃሉ፤ አሰሪና ሰራተኛም እርስ በርስ ደረጃ ይሰጣጣሉ።",
    sectorsTitle: "አገልግሎታችን ለማን ነው?",
    s1Title: "ለባለትዳሮች እና ቤተሰቦች",
    s1Desc:
      "ዋስትና እና የተረጋገጠ መታወቂያ ያላቸው የቤት ሰራተኞችን፣ ሞግዚቶችን እና ምግብ አብሳዮችን በአስተማማኝ ሁኔታ ይቅጠሩ።",
    s2Title: "ለአርሶ አደሮች እና ባለሃብቶች",
    s2Desc:
      "ለእርሻ፣ ለግንባታ እና ለኢንቨስትመንት የሚሆኑ በርካታ የቀን ሰራተኞችን በአንድ ጊዜ በትክክለኛ ዋጋ ያግኙ።",
    calcTitle: "ግልጽ የኮሚሽን እና የEscrow ማስያ (Calculator)",
    calcDesc: "ከመቅጠርዎ በፊት ቋሚውን 10% ኮሚሽን እዚህ ያረጋግጡ፦",
    wageLabel: "የአንድ ሰራተኛ ክፍያ (በብር)",
    workersLabel: "የሰራተኞች ብዛት",
    totalWage: "የሰራተኞች ጠቅላላ ክፍያ",
    commission: "ቋሚ የአገልግሎት ኮሚሽን (10%)",
    totalEscrow: "በEscrow የሚያዝ ጠቅላላ ገንዘብ",
    footer: "የመመረቂያ ፕሮጀክት — የተረጋገጠ የሰራተኛ ማገናኛ ዲጂታል ሲስተም",
  },
  ti: {
    brand: "ኣማንዎርክ (AmanWork)",
    tagline: "ሕጋዊ መራኸቢ ሰራሕተኛታትን ሰራሕተኛታት መዓልትን",
    heroTitle: "ዝተረጋገጹ ሰራሕተኛታት ገዛን መዓልትን ብዘይ ምትላል ይቑጸሩ።",
    heroDesc:
      "ንሰብ ሓዳር፣ ሓረስቶትን ሰብ ሃፍትን ምስ መንነትን ውሕስናን ዘለዎም ሰራሕተኛታት ብቀጥታ ዘራኽብ—ብ10% ቀዋሚ ኮሚሽንን ብEscrow ውሕስና ክፍሊትን ዝሰርሕ ሲስተም።",
    ctaHire: "ሰራሕተኛ ድለይ",
    ctaPost: "ስራሕ ለጥፍ",
    ctaRegister: "ተመዝገብ / እቶ",
    badge: "ብመንነትን ውሕስናን ዝተረጋገጸ",
    pillarsTitle: "ንምንታይ ኣማንዎርክ ትመርጹ?",
    p1Title: "ምርግጋጽ መንነትን ውሕስናን",
    p1Desc:
      "ነፍሲ ወከፍ ሰራሕተኛን ደላላይን ቅድሚ ምርኻቡ ናይ ቀበሌ/ሃገራዊ መንነትን ሓበሬታ ውሕስናን ብAdmin ይረጋገጽ።",
    p2Title: "ውሕስና ክፍሊት Escrow",
    p2Desc:
      "ዝኸፈልዎ ገንዘብ እቲ ሰራሕተኛ ስራሕ ክሳብ ዝጅምር ብሲስተም ይተሓዝ፤ ምጥፍፋእ ገንዘብ የለን።",
    p3Title: "ግልጽን ቀዋምን 10% ኮሚሽን",
    p3Desc:
      "ዘይግቡእ ክፍሊት ደላላይ የለን። እቲ ኮሚሽን ኣቐዲሙ ብግልጺ ብሲስተም ይጽብጸብ።",
    p4Title: "ምቁጽጻር ሓሶት ምልክታን Ratingን",
    p4Desc:
      "ምልክታታት ብAdmin ተፈቲሾም ይወጹ፤ ኣስራሕን ሰራሕተኛን ድማ ንሓድሕዶም ደረጃ ይወሃሃቡ።",
    sectorsTitle: "ኣገልግሎትና ንመን እዩ?",
    s1Title: "ንሰብ ሓዳርን ስድራቤታትን",
    s1Desc:
      "ውሕስናን ዝተረጋገጸ መንነትን ዘለዎም ሰራሕተኛታት ገዛን መዕበይቲ ህጻናትን ብውሑስ መንገዲ ይቑጸሩ።",
    s2Title: "ንሓረስቶትን ሰብ ሃፍትን",
    s2Desc:
      "ንሕርሻ፣ ንህንጻን ንኢንቨስትመንትን ዝኾኑ ብዙሓት ሰራሕተኛታት መዓልቲ ብቅልጡፍን ብግቡእ ዋጋን ይርከቡ።",
    calcTitle: "ግልጺ መጽብጸቢ ኮሚሽንን Escrowን",
    calcDesc: "ቅድሚ ምቑጻርኩም ነቲ ቀዋሚ 10% ኮሚሽን ኣብዚ ፈትኑ፦",
    wageLabel: "ክፍሊት ሓደ ሰራሕተኛ (ብር)",
    workersLabel: "በዝሒ ሰራሕተኛታት",
    totalWage: "ጠቅላላ ክፍሊት ሰራሕተኛታት",
    commission: "ቀዋሚ ኮሚሽን (10%)",
    totalEscrow: "ብEscrow ዝተሓዝ ጠቅላላ ገንዘብ",
    footer: "ፕሮጀክት መመረቕታ — ዝተረጋገጸ ዲጂታል መራኸቢ ሰራሕተኛታት",
  },
};

export default function HomePage() {
  const { lang } = useLang();
  const [wage, setWage] = useState<number>(3000);
  const [workersCount, setWorkersCount] = useState<number>(1);

  const t = content[lang];
  const baseTotal = (wage || 0) * (workersCount || 1);
  const commissionFee = Math.round(baseTotal * 0.1);
  const escrowTotal = baseTotal + commissionFee;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                {t.brand}
              </span>
              <p className="hidden text-xs text-slate-500 sm:block">
                {t.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />

            <Link
              href="/auth"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              {t.ctaRegister}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 py-16 text-white sm:py-24">
        <div className="mx-auto max-w-6xl px-4">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300">
              <BadgeCheck className="h-4 w-4" />
              <span>{t.badge}</span>
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t.heroTitle}
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
              {t.heroDesc}
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/workers"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-emerald-400"
              >
                <Users className="h-4 w-4" />
                {t.ctaHire}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/jobs/new"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/70 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-700"
              >
                {t.ctaPost}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Target Sectors: Households & Farmers/Investors */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="mb-8 text-center text-2xl font-bold text-slate-900 sm:text-3xl">
          {t.sectorsTitle}
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <HomeIcon className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">{t.s1Title}</h3>
            <p className="mt-2 leading-relaxed text-slate-600">{t.s1Desc}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Tractor className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">{t.s2Title}</h3>
            <p className="mt-2 leading-relaxed text-slate-600">{t.s2Desc}</p>
          </div>
        </div>
      </section>

      {/* 4 Trust Pillars */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="mb-10 text-center text-2xl font-bold text-slate-900 sm:text-3xl">
            {t.pillarsTitle}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-slate-50 p-6">
              <ShieldCheck className="mb-3 h-8 w-8 text-emerald-600" />
              <h3 className="font-bold text-slate-900">{t.p1Title}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.p1Desc}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-6">
              <Lock className="mb-3 h-8 w-8 text-emerald-600" />
              <h3 className="font-bold text-slate-900">{t.p2Title}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.p2Desc}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-6">
              <CheckCircle2 className="mb-3 h-8 w-8 text-emerald-600" />
              <h3 className="font-bold text-slate-900">{t.p3Title}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.p3Desc}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-6">
              <Star className="mb-3 h-8 w-8 text-emerald-600" />
              <h3 className="font-bold text-slate-900">{t.p4Title}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.p4Desc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Standardized Commission & Escrow Calculator */}
      <section className="mx-auto max-w-4xl px-4 py-14">
        <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-md sm:p-10">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Calculator className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                {t.calcTitle}
              </h2>
              <p className="text-sm text-slate-600">{t.calcDesc}</p>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                {t.wageLabel}
              </label>
              <input
                type="number"
                min={100}
                value={wage}
                onChange={(e) => setWage(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                {t.workersLabel}
              </label>
              <input
                type="number"
                min={1}
                value={workersCount}
                onChange={(e) => setWorkersCount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>
          </div>

          <div className="mt-6 grid gap-4 rounded-2xl bg-slate-900 p-5 text-white sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-400">{t.totalWage}</p>
              <p className="mt-1 text-xl font-bold">
                {baseTotal.toLocaleString()} ETB
              </p>
            </div>
            <div>
              <p className="text-xs text-emerald-300">{t.commission}</p>
              <p className="mt-1 text-xl font-bold text-emerald-400">
                {commissionFee.toLocaleString()} ETB
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">{t.totalEscrow}</p>
              <p className="mt-1 text-xl font-bold">
                {escrowTotal.toLocaleString()} ETB
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-500">
        © 2026 AmanWork — {t.footer}
      </footer>
    </div>
  );
}