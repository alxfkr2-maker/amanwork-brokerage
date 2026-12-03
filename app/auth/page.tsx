"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLang, LanguageSwitcher } from "@/components/LanguageProvider";
import AuthBox from "@/components/AuthBox";

export default function AuthPage() {
  const { t } = useLang();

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

        <AuthBox />
      </div>
    </div>
  );
}