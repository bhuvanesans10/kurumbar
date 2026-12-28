"use client";

import SitePageShell from "@/components/SitePageShell";
import JobsSection from "@/components/JobsSection";

export default function JobsPage() {
  return <SitePageShell>{(lang) => <JobsSection lang={lang} />}</SitePageShell>;
}
