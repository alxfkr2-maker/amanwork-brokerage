"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { Globe } from "lucide-react";
import { Lang, translations } from "@/lib/translations";

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (typeof translations)[Lang];
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "en",
  setLang: () => {},
  t: translations.en,
});

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("amanwork-lang", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("amanwork-lang", callback);
  };
}

function getSnapshot(): Lang {
  const saved = localStorage.getItem("amanwork_lang");
  if (saved === "am" || saved === "ti" || saved === "en") return saved;
  return "en";
}

function getServerSnapshot(): Lang {
  return "en";
}

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function setLang(newLang: Lang) {
    localStorage.setItem("amanwork_lang", newLang);
    window.dispatchEvent(new Event("amanwork-lang"));
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translations[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}

export function LanguageSwitcher() {
  const { lang, setLang } = useLang();

  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs font-medium">
      <Globe className="ml-1.5 h-3.5 w-3.5 text-slate-500" />
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-md px-2 py-1 transition ${
          lang === "en"
            ? "bg-white text-emerald-700 shadow-sm"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("am")}
        className={`rounded-md px-2 py-1 transition ${
          lang === "am"
            ? "bg-white text-emerald-700 shadow-sm"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        አማ
      </button>
      <button
        type="button"
        onClick={() => setLang("ti")}
        className={`rounded-md px-2 py-1 transition ${
          lang === "ti"
            ? "bg-white text-emerald-700 shadow-sm"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        ትግ
      </button>
    </div>
  );
}