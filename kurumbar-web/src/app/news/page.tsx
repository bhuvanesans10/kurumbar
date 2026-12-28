"use client";

import SitePageShell from "@/components/SitePageShell";
import NewsSection from "@/components/NewsSection";

export default function NewsPage() {
  return <SitePageShell>{(lang) => <NewsSection lang={lang} />}</SitePageShell>;
}
