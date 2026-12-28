"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import RouteTransitionOverlay from "@/components/RouteTransitionOverlay";

export type SiteLang = "ta" | "en";

interface SitePageShellProps {
  children: (lang: SiteLang) => ReactNode;
}

export default function SitePageShell({ children }: SitePageShellProps) {
  const pathname = usePathname();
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
      <RouteTransitionOverlay />
      <Header lang={lang} setLang={setLang} />
      <main key={pathname} className="flex-1 page-transition-enter">
        {children(lang)}
      </main>
      <Footer lang={lang} />
    </div>
  );
}
