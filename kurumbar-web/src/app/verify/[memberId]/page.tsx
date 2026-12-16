"use client";

import { use, useState } from "react";
import Header from "@/components/Header";
import IdVerificationWidget from "@/components/IdVerificationWidget";
import Footer from "@/components/Footer";

export default function VerifyMemberByIdPage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const { memberId } = use(params);
  const [lang, setLang] = useState<"ta" | "en">("ta");
  const decodedId = decodeURIComponent(memberId || "").trim();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF5]">
      <Header lang={lang} setLang={setLang} />
      <main className="flex-1 pt-6">
        <IdVerificationWidget lang={lang} initialMemberId={decodedId} />
      </main>
      <Footer lang={lang} />
    </div>
  );
}
