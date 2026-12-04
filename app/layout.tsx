import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AmanWork — International Workforce Recruitment & Escrow Platform",
  description:
    "Verified international workforce recruitment and multi-company labor SaaS. Connect employers, licensed agencies, and ID-verified workers with digital contracts, transparent 10% employer-paid fees, and protected payment workflows.",
  keywords: [
    "AmanWork",
    "workforce recruitment",
    "verified workers",
    "employment agency SaaS",
    "Ethiopia recruitment",
    "international labor platform",
    "escrow contracts",
  ],
  openGraph: {
    title: "AmanWork — Verified Workforce & Multi-Company Recruitment SaaS",
    description:
      "Hire ID- and guarantor-verified domestic, agricultural, daily, and skilled workers with digital agreements and zero worker recruitment fees.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
