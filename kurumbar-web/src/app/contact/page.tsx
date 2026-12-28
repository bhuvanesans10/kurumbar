"use client";

import SitePageShell from "@/components/SitePageShell";
import ContactSection from "@/components/ContactSection";

export default function ContactPage() {
  return <SitePageShell>{(lang) => <ContactSection lang={lang} />}</SitePageShell>;
}
