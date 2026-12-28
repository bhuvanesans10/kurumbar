"use client";

import SitePageShell from "@/components/SitePageShell";
import GallerySection from "@/components/GallerySection";

export default function GalleryPage() {
  return <SitePageShell>{(lang) => <GallerySection lang={lang} />}</SitePageShell>;
}
