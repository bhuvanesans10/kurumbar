"use client";

import SitePageShell from "@/components/SitePageShell";
import MarketplaceSection from "@/components/MarketplaceSection";

export default function MarketplacePage() {
  return (
    <SitePageShell>{(lang) => <MarketplaceSection lang={lang} />}</SitePageShell>
  );
}
