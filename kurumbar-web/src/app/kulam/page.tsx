"use client";

import SitePageShell from "@/components/SitePageShell";
import KulamDirectorySection from "@/components/KulamDirectorySection";

export default function KulamPage() {
  return (
    <SitePageShell>{(lang) => <KulamDirectorySection lang={lang} />}</SitePageShell>
  );
}
