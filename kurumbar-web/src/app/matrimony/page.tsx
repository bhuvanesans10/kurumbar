"use client";

import SitePageShell from "@/components/SitePageShell";
import MatrimonySection from "@/components/MatrimonySection";

export default function MatrimonyPage() {
  return <SitePageShell>{(lang) => <MatrimonySection lang={lang} />}</SitePageShell>;
}
