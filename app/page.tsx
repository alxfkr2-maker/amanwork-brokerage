"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";
import AuthBox from "@/components/AuthBox";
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
  Globe2,
} from "lucide-react";

const content = {
  en: {
    brand: "AmanWork",
    tagline: "Global Verified Workforce & Labor Brokerage",
    heroTitle: "Hire Verified Domestic & Daily Workers Safely — Worldwide.",
    heroDesc:
      "A trusted digital marketplace connecting families, farmers, and global enterprises with ID- and guarantor-verified workers—protected by 10% standardized fees and Escrow.",
    badge: "Dual OTP • ID & Guarantor Verified • Global Standard",
    welcomeBack: "You are signed in!",
    goDashboard: "Open My Dashboard",
    browseWorkers: "Browse Verified Workers",
    jobsEscrow: "Jobs & Escrow Contracts",
    pillarsTitle: "Enterprise Trust & Security Architecture",
    p1Title: "100% Identity & Guarantor Verified",
    p1Desc:
      "Every worker and broker submits National/Kebele ID and guarantor contacts reviewed by Admin before matching.",
    p2Title: "Escrow Payment Protection",
    p2Desc:
      "Funds are held safely via Chapa, Telebirr SuperApp, or bank transfer and released only after confirmation.",
    p3Title: "Standardized 10% Commission",
    p3Desc:
      "Zero hidden fees or price inflation. Fixed transparent brokerage fee calculated automatically.",
    p4Title: "Verified Ratings & Anti-Fake Control",
    p4Desc:
      "All job posts are moderated to stop fraud, and mutual 1–5 star ratings build lasting trust.",
    sectorsTitle: "Built for Households, Farms & Enterprises",
    s1Title: "Households & Couples",
    s1Desc:
      "Hire background-checked housekeepers, nannies, cooks, and caregivers with verified guarantors.",
    s2Title: "Farmers, Investors & Businesses",
    s2Desc:
      "Recruit organized teams of daily, agricultural, and skilled workers at transparent wages.",
    howTitle: "How It Works in 3 Steps",
    h1: "1. Register & Verify OTP",
    h1d: "Sign up using any international phone or free Email OTP and submit ID documents.",
    h2: "2. Match & Fund Escrow",
    h2d: "Select a verified worker or moderated job and lock funds safely with a 10% fee.",
    h3: "3. Confirm & Rate",
    h3d: "Confirm arrival to release Escrow funds and rate your experience.",
    calcTitle: "Global Multi-Currency Commission & Escrow Calculator",
    calcDesc: "Calculate transparent 10% fees in your preferred currency:",
    currencyLabel: "Currency",
    wageLabel: "Agreed Wage",
    workersLabel: "Number of Workers",
    totalWage: "Workers Total Wage",
    commission: "Standardized Fee (10%)",
    totalEscrow: "Total Protected in Escrow",
    footer: "Global Verified Workforce & Labor Brokerage Platform",
  },
  am: {
    brand: "አማንዎርክ (AmanWork)",
    tagline: "ዓለም አቀፍ የተረጋገጠ የሰራተኛ ማገናኛ",
    heroTitle: "የተረጋገጡ የቤት እና የቀን ሰራተኞችን በአስተማማኝ ሁኔታ ይቅጠሩ።",
    heroDesc:
      "ባለትዳሮችን፣ አርሶ አደሮችን እና ድርጅቶችን መታወቂያና ዋስትና ካላቸው ሰራተኞች ጋር በቀጥታ የሚያገናኝ—በ10% ቋሚ ኮሚሽን እና በEscrow የተደገፈ ፕሮፌሽናል ሲስተም።",
    badge: "Dual OTP • በመታወቂያና ዋስትና የተረጋገጠ",
    welcomeBack: "ወደ አካውንትዎ ገብተዋል!",
    goDashboard: "ወደ ዳሽቦርዴ ግባ",
    browseWorkers: "ሰራተኞችን ይፈልጉ",
    jobsEscrow: "ስራዎች እና Escrow",
    pillarsTitle: "የሲስተሙ የደህንነት እና የመተማመን መሰረቶች",
    p1Title: "የማንነት እና የዋስትና ማረጋገጫ",
    p1Desc:
      "ማንኛውም ሰራተኛ እና ደላላ ከመገናኘቱ በፊት መታወቂያ እና የዋስ መረጃ በAdmin ይረጋገጣል።",
    p2Title: "የEscrow አስተማማኝ ክፍያ",
    p2Desc:
      "ክፍያ በChapa፣ በTelebirr SuperApp ወይም በባንክ ተይዞ ሰራተኛው ሲደርስ ብቻ ይለቀቃል።",
    p3Title: "ቋሚ እና ግልጽ 10% ኮሚሽን",
    p3Desc:
      "ያልተገባ የደላላ ክፍያ የለም። ኮሚሽኑ አስቀድሞ በግልጽ በሲስተሙ ይሰላል።",
    p4Title: "የውሸት ማስታወቂያ ቁጥጥር እና Rating",
    p4Desc:
      "ማስታወቂያዎች በAdmin ተፈትሸው ይለቀቃሉ፤ አሰሪና ሰራተኛም እርስ በርስ ደረጃ ይሰጣጣሉ።",
    sectorsTitle: "አገልግሎታችን ለማን ነው?",
    s1Title: "ለባለትዳሮች እና ቤተሰቦች",
    s1Desc:
      "ዋስትና እና የተረጋገጠ መታወቂያ ያላቸው የቤት ሰራተኞችን እና ሞግዚቶችን በደህንነት ይቅጠሩ።",
    s2Title: "ለአርሶ አደሮች፣ ባለሃብቶች እና ድርጅቶች",
    s2Desc:
      "ለእርሻ፣ ለግንባታ እና ለንግድ የሚሆኑ በርካታ የቀንና ባለሙያ ሰራተኞችን በትክክለኛ ዋጋ ያግኙ።",
    howTitle: "በ3 ቀላል ደረጃዎች እንዴት ይሰራል?",
    h1: "1. በOTP ይመዝገቡ እና ያረጋግጡ",
    h1d: "በማንኛውም ሀገር ስልክ ወይም በEmail OTP ተመዝግበው መታወቂያ ይላኩ።",
    h2: "2. ይምረጡ እና በEscrow ይክፈሉ",
    h2d: "የተረጋገጠ ሰራተኛ መርጠው ክፍያውን ከ10% ኮሚሽን ጋር በEscrow ያስቀምጡ።",
    h3: "3. ያረጋግጡ እና ደረጃ ይስጡ",
    h3d: "ሰራተኛው ስራ ሲጀምር ክፍያውን ለቀው 1–5 ኮከብ Rating ይስጡ።",
    calcTitle: "ዓለም አቀፍ የኮሚሽን እና የEscrow ማስያ",
    calcDesc: "በመረጡት ምንዛሬ ቋሚውን 10% ኮሚሽን ያረጋግጡ፦",
    currencyLabel: "ምንዛሬ (Currency)",
    wageLabel: "የአንድ ሰራተኛ ክፍያ",
    workersLabel: "የሰራተኞች ብዛት",
    totalWage: "የሰራተኞች ጠቅላላ ክፍያ",
    commission: "ቋሚ ኮሚሽን (10%)",
    totalEscrow: "በEscrow የሚያዝ ጠቅላላ ገንዘብ",
    footer: "ዓለም አቀፍ የተረጋገጠ የሰራተኛ ማገናኛ ዲጂታል ሲስተም",
  },
  ti: {
    brand: "ኣማንዎርክ (AmanWork)",
    tagline: "ዓለምለኻዊ ዝተረጋገጸ መራኸቢ ሰራሕተኛታት",
    heroTitle: "ዝተረጋገጹ ሰራሕተኛታት ገዛን መዓልትን ብውሑስ መንገዲ ይቑጸሩ።",
    heroDesc:
      "ንሰብ ሓዳር፣ ሓረስቶት፣ ሰብ ሃፍትን ትካላትን ምስ መንነትን ውሕስናን ዘለዎም ሰራሕተኛታት ብቀጥታ ዘራኽብ—ብ10% ቀዋሚ ኮሚሽንን ብEscrowን ዝሰርሕ ሲስተም።",
    badge: "Dual OTP • ብመንነትን ውሕስናን ዝተረጋገጸ",
    welcomeBack: "ናብ ኣካውንትካ ኣቲኻ ኣለኻ!",
    goDashboard: "ናብ ዳሽቦርደይ እቶ",
    browseWorkers: "ሰራሕተኛታት ድለይ",
    jobsEscrow: "ስርሓትን Escrowን",
    pillarsTitle: "መሰረት ውሕስነትን እምነትን",
    p1Title: "ምርግጋጽ መንነትን ውሕስናን",
    p1Desc:
      "ነፍሲ ወከፍ ሰራሕተኛን ደላላይን ቅድሚ ምርኻቡ መንነትን ሓበሬታ ውሕስናን ብAdmin ይረጋገጽ።",
    p2Title: "ውሕስና ክፍሊት Escrow",
    p2Desc:
      "ክፍሊት ብChapa፣ ብTelebirr SuperApp ወይ ብባንኪ ተታሒዙ ስራሕ ምስ ተጀመረ ጥራይ ይልቀቕ።",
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
    s2Title: "ንሓረስቶት፣ ሰብ ሃፍትን ትካላትን",
    s2Desc:
      "ንሕርሻ፣ ንህንጻን ንንግድን ዝኾኑ ብዙሓት ሰራሕተኛታት መዓልቲ ብግቡእ ዋጋ ይርከቡ።",
    howTitle: "ብ3 ቀለልቲ ስጉምትታት ከመይ ይሰርሕ?",
    h1: "1. ብOTP ተመዝገብን ኣረጋግጽን",
    h1d: "ብዝኾነ ሃገር ስልኪ ወይ ብEmail OTP ተመዝጊብካ መንነት ልኣኽ።",
    h2: "2. ምረጽን ብEscrow ክፈልን",
    h2d: "ዝተረጋገጸ ሰራሕተኛ መሪጽካ ምስ 10% ኮሚሽን ብEscrow ኣቐምጥ።",
    h3: "3. ኣረጋግጽን ደረጃ ሃብን",
    h3d: "ሰራሕተኛ ምስ በጽሐ ገንዘብ ልቀቕ እሞ ካብ 1–5 ኮኾብ Rating ሃብ።",
    calcTitle: "ዓለምለኻዊ መጽብጸቢ ኮሚሽንን Escrowን",
    calcDesc: "ብዝደለኻዮ ባጤራ ነቲ ቀዋሚ 10% ኮሚሽን ኣብዚ ፈትኖ፦",
    currencyLabel: "ባጤራ (Currency)",
    wageLabel: "ክፍሊት ሓደ ሰራሕተኛ",
    workersLabel: "በዝሒ ሰራሕተኛታት",
    totalWage: "ጠቅላላ ክፍሊት ሰራሕተኛታት",
    commission: "ቀዋሚ ኮሚሽን (10%)",
    totalEscrow: "ብEscrow ዝተሓዝ ጠቅላላ ገንዘብ",
    footer: "ዓለምለኻዊ ዝተረጋገጸ መራኸቢ ሰራሕተኛታት",
  },
};

export default function HomePage() {
  const { lang } = useLang();
  const [wage, setWage] = useState<number>(3000);
  const [workersCount, setWorkersCount] = useState<number>(1);
  const [currency, setCurrency] = useState<string>("ETB");
  const [loggedUser, setLoggedUser] = useState<{
    fullName: string;
    role: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      const res = await fetch("/api/auth/me");
      if (!cancelled && res.ok) {
        const data = await res.json();
        if (data.user) setLoggedUser(data.user);
      }
    }
    checkAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  const t = content[lang];
  const baseTotal = (wage || 0) * (workersCount || 1);
  const commissionFee = Math.round(baseTotal * 0.1);
  const escrowTotal = baseTotal + commissionFee;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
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
            {loggedUser && (
              <Link
                href="/dashboard"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                {t.goDashboard}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Split Hero Section with Embedded Login & Sign Up */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 py-14 text-white sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300">
              <Globe2 className="h-4 w-4" />
              <span>{t.badge}</span>
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t.heroTitle}
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
              {t.heroDesc}
            </p>

            <div className="mt-8 grid gap-3 text-xs text-slate-300 sm:grid-cols-3">
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-400" />
                <span>ID & Guarantor Verified</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <Lock className="h-5 w-5 shrink-0 text-emerald-400" />
                <span>10% Fee & Escrow Protected</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <Users className="h-5 w-5 shrink-0 text-emerald-400" />
                <span>Any Country Phone & Email</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            {loggedUser ? (
              <div className="rounded-3xl border border-emerald-500/30 bg-white p-7 text-slate-900 shadow-2xl">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <BadgeCheck className="h-4 w-4" /> {t.welcomeBack}
                </span>
                <h2 className="mt-3 text-2xl font-bold">
                  {loggedUser.fullName}
                </h2>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  {loggedUser.role.replace("_", " ")}
                </p>

                <div className="mt-6 space-y-3">
                  <Link
                    href="/dashboard"
                    className="flex w-full items-center justify-between rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    <span>{t.goDashboard}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/workers"
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
                  >
                    <span>{t.browseWorkers}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/jobs"
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
                  >
                    <span>{t.jobsEscrow}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <AuthBox />
            )}
          </div>
        </div>
      </section>

      {/* Target Sectors */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="mb-8 text-center text-2xl font-bold text-slate-900 sm:text-3xl">
          {t.sectorsTitle}
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <HomeIcon className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">{t.s1Title}</h3>
            <p className="mt-2 leading-relaxed text-slate-600">{t.s1Desc}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Tractor className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">{t.s2Title}</h3>
            <p className="mt-2 leading-relaxed text-slate-600">{t.s2Desc}</p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="mb-10 text-center text-2xl font-bold text-slate-900 sm:text-3xl">
            {t.howTitle}
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h3 className="text-lg font-bold text-emerald-700">{t.h1}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.h1d}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h3 className="text-lg font-bold text-emerald-700">{t.h2}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.h2d}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h3 className="text-lg font-bold text-emerald-700">{t.h3}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.h3d}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Trust Pillars */}
      <section className="border-y border-slate-200 bg-slate-50 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="mb-10 text-center text-2xl font-bold text-slate-900 sm:text-3xl">
            {t.pillarsTitle}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <ShieldCheck className="mb-3 h-8 w-8 text-emerald-600" />
              <h3 className="font-bold text-slate-900">{t.p1Title}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.p1Desc}</p>
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <Lock className="mb-3 h-8 w-8 text-emerald-600" />
              <h3 className="font-bold text-slate-900">{t.p2Title}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.p2Desc}</p>
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <CheckCircle2 className="mb-3 h-8 w-8 text-emerald-600" />
              <h3 className="font-bold text-slate-900">{t.p3Title}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.p3Desc}</p>
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <Star className="mb-3 h-8 w-8 text-emerald-600" />
              <h3 className="font-bold text-slate-900">{t.p4Title}</h3>
              <p className="mt-2 text-sm text-slate-600">{t.p4Desc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-Currency Interactive Commission & Escrow Calculator */}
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

          <div className="grid gap-6 sm:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                {t.currencyLabel}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                <option value="ETB">ETB (Ethiopian Birr)</option>
                <option value="USD">USD ($ US Dollar)</option>
                <option value="EUR">EUR (€ Euro)</option>
                <option value="GBP">GBP (£ British Pound)</option>
                <option value="AED">AED (UAE Dirham)</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                {t.wageLabel} ({currency})
              </label>
              <input
                type="number"
                min={1}
                value={wage}
                onChange={(e) => setWage(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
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
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 grid gap-4 rounded-2xl bg-slate-900 p-5 text-white sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-400">{t.totalWage}</p>
              <p className="mt-1 text-xl font-bold">
                {baseTotal.toLocaleString()} {currency}
              </p>
            </div>
            <div>
              <p className="text-xs text-emerald-300">{t.commission}</p>
              <p className="mt-1 text-xl font-bold text-emerald-400">
                {commissionFee.toLocaleString()} {currency}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">{t.totalEscrow}</p>
              <p className="mt-1 text-xl font-bold">
                {escrowTotal.toLocaleString()} {currency}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Footer with Legal Links */}
      <footer className="border-t border-slate-200 bg-white py-8 text-sm text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
          <p>© 2026 AmanWork — {t.footer}</p>
          <div className="flex gap-6 font-medium">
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