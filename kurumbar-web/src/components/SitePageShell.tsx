"use client";

import { useEffect, useState, type ReactNode } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export type SiteLang = "ta" | "en";

interface SitePageShellProps {
  children: (lang: SiteLang) => ReactNode;
}

export default function SitePageShell({ children }: SitePageShellProps) {
  const [lang, setLangState] = useState<SiteLang>("ta");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("kurumbar_lang");
      if (saved === "ta" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const setLang = (next: SiteLang) => {
    setLangState(next);
    try {
      localStorage.setItem("kurumbar_lang", next);
    } catch {
      // Ignore storage access restrictions
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF5] text-[#1E293B] font-sans">
      <Header lang={lang} setLang={setLang} />
      <main className="flex-1">{children(lang)}</main>
      <Footer lang={lang} />
    </div>
  );
}
