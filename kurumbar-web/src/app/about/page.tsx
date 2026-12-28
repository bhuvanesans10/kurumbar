"use client";

import SitePageShell from "@/components/SitePageShell";
import AboutSection from "@/components/AboutSection";

export default function AboutPage() {
  return <SitePageShell>{(lang) => <AboutSection lang={lang} />}</SitePageShell>;
}
