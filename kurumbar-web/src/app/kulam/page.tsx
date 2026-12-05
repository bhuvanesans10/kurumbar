"use client";

import { useState } from "react";
import Header from "@/components/Header";
import KulamDirectorySection from "@/components/KulamDirectorySection";
import Footer from "@/components/Footer";

export default function KulamPage() {
  const [lang, setLang] = useState<"ta" | "en">("ta");

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF5]">
      <Header lang={lang} setLang={setLang} />
      <main className="flex-1">
        <KulamDirectorySection lang={lang} />
      </main>
      <Footer lang={lang} />
    </div>
  );
}
