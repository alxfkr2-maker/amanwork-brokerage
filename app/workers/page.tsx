"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Globe2,
  Loader2,
  MapPin,
  PlusCircle,
  Search,
  Star,
  Users,
} from "lucide-react";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";
import { COUNTRIES } from "@/lib/phone";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";

interface WorkerCard {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  isVerified: boolean;
  category: string;
  skills: string;
  experienceYears: number;
  expectedWage: number;
  wageUnit: string;
  currency: string;
  country: string;
  location: string;
  bio: string | null;
  avgRating: number | null;
  reviewCount: number;
}

const categoryLabels: Record<string, string> = {
  DOMESTIC: "Domestic Worker (የቤት ሰራተኛ)",
  DAILY_LABOR: "Daily Laborer (የቀን ሰራተኛ)",
  FARM_LABOR: "Farm Laborer (የእርሻ ሰራተኛ)",
  SKILLED: "Skilled / Driver (ባለሙያ / ሹፌር)",
};

export default function WorkersPage() {
  const { t } = useLang();

  const [workers, setWorkers] = useState<WorkerCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [search, setSearch] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState("DOMESTIC");
  const [skills, setSkills] = useState("");
  const [experienceYears, setExperienceYears] = useState("1");
  const [expectedWage, setExpectedWage] = useState("3500");
  const [wageUnit, setWageUnit] = useState("MONTHLY");
  const [currency, setCurrency] = useState("ETB");
  const [country, setCountry] = useState("ET");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState("");
  const [formErr, setFormErr] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadWorkers() {
      const params = new URLSearchParams();
      if (categoryFilter) params.set("category", categoryFilter);
      if (countryFilter) params.set("country", countryFilter);
      if (search.trim()) params.set("search", search.trim());
      if (verifiedOnly) params.set("verifiedOnly", "true");

      const res = await fetch(`/api/workers?${params.toString()}`);
      if (!cancelled && res.ok) {
        const data = await res.json();
        setWorkers(data.workers || []);
      }
      if (!cancelled) setLoading(false);
    }

    loadWorkers();
    return () => {
      cancelled = true;
    };
  }, [categoryFilter, countryFilter, verifiedOnly, refreshKey, search]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setFormErr("");
    setFormMsg("");
    setSaving(true);

    try {
      const res = await fetch("/api/workers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          skills,
          experienceYears: Number(experienceYears),
          expectedWage: Number(expectedWage),
          wageUnit,
          currency,
          country,
          location,
          bio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormErr(data.error || "Could not save profile.");
      } else {
        setFormMsg("Worker profile saved and listed!");
        setShowForm(false);
        setRefreshKey((k) => k + 1);
      }
    } catch {
      setFormErr("Network error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard"
              className="mb-2 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700"
            >
              <ArrowLeft className="h-4 w-4" />
              {t.common.backDashboard}
            </Link>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
              <Users className="h-7 w-7 text-emerald-600" />
              {t.workers.title}
            </h1>
            <p className="text-sm text-slate-500">{t.workers.subtitle}</p>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <button
              onClick={() => setShowForm(!showForm)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              <PlusCircle className="h-4 w-4" />
              {showForm ? t.workers.closeBtn : t.workers.registerBtn}
            </button>
          </div>
        </div>

        {showForm && (
          <div className="mb-8 rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-900">
              {t.workers.registerBtn}
            </h2>
            {formErr && (
              <div className="mb-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
                {formErr}
              </div>
            )}
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.jobs.categoryLabel}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="DOMESTIC">
                      Domestic Worker (የቤት ሰራተኛ)
                    </option>
                    <option value="DAILY_LABOR">
                      Daily Laborer (የቀን ሰራተኛ)
                    </option>
                    <option value="FARM_LABOR">
                      Farm Laborer (የእርሻ ሰራተኛ)
                    </option>
                    <option value="SKILLED">Skilled / Driver</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.workers.expectedWage} ({currency})
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={expectedWage}
                    onChange={(e) => setExpectedWage(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Wage Unit
                  </label>
                  <select
                    value={wageUnit}
                    onChange={(e) => setWageUnit(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="MONTHLY">{t.common.perMonth}</option>
                    <option value="DAILY">{t.common.perDay}</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.workers.skills}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Cooking, Childcare, Cleaning, Harvesting"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.workers.experience}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Country
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {t.jobs.locationLabel}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Bole, Addis Ababa / Dubai"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Bio (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Brief introduction..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Worker Profile
              </button>
            </form>
          </div>
        )}

        {formMsg && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {formMsg}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder={t.workers.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t.workers.allCategories}</option>
            <option value="DOMESTIC">Domestic Workers</option>
            <option value="DAILY_LABOR">Daily Laborers</option>
            <option value="FARM_LABOR">Farm Laborers</option>
            <option value="SKILLED">Skilled / Drivers</option>
          </select>

          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Countries</option>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            {t.workers.verifiedOnly}
          </label>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">{t.common.loading}</p>
        ) : workers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No workers found yet.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {workers.map((w) => (
              <div
                key={w.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="flex items-center gap-1.5 text-lg font-bold text-slate-900">
                        {w.fullName}
                        {w.isVerified && (
                          <BadgeCheck
                            className="h-5 w-5 text-emerald-600"
                            aria-label="Verified"
                          />
                        )}
                      </h3>
                      <span className="mt-1 inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                        {categoryLabels[w.category] || w.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      {w.avgRating ? `${w.avgRating} (${w.reviewCount})` : "New"}
                    </div>
                  </div>

                  <p className="mt-3 text-sm font-medium text-slate-800">
                    {t.workers.skills}: {w.skills}
                  </p>
                  {w.bio && (
                    <p className="mt-1 text-xs text-slate-500">{w.bio}</p>
                  )}

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <Globe2 className="h-3.5 w-3.5 text-slate-400" />
                      {w.country} •{" "}
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {w.location}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                      {w.experienceYears} {t.workers.experience}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Contact: {w.phone} (full phone shared after Escrow)
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="mb-3 flex items-baseline justify-between">
                    <span className="text-xs text-slate-500">
                      {t.workers.expectedWage}
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {w.expectedWage.toLocaleString()} {w.currency || "ETB"}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        /{" "}
                        {w.wageUnit === "DAILY"
                          ? t.common.perDay
                          : t.common.perMonth}
                      </span>
                    </span>
                  </div>

                  <Link
                    href={`/jobs?hireWorkerId=${w.userId}&wage=${w.expectedWage}&currency=${w.currency || "ETB"}`}
                    className="block w-full rounded-xl bg-slate-900 py-2.5 text-center text-xs font-bold text-white transition hover:bg-emerald-700"
                  >
                    Send Contract Offer (10% Employer Fee)
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
