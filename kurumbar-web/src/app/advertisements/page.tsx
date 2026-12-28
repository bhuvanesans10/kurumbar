"use client";

import SitePageShell from "@/components/SitePageShell";
import ShopAdsSection from "@/components/ShopAdsSection";

export default function AdvertisementsPage() {
  return <SitePageShell>{(lang) => <ShopAdsSection lang={lang} />}</SitePageShell>;
}
