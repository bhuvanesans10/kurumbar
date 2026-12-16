"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import IdVerificationWidget from "@/components/IdVerificationWidget";
import Footer from "@/components/Footer";

function VerifyContent({ lang }: { lang: "ta" | "en" }) {
  const searchParams = useSearchParams();
  const idParam = searchParams.get("id") || searchParams.get("membershipId") || undefined;
  return <IdVerificationWidget lang={lang} initialMemberId={idParam} />;
}

export default function VerifyPage() {
  const [lang, setLang] = useState<"ta" | "en">("ta");

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF5]">
      <Header lang={lang} setLang={setLang} />
      <main className="flex-1 pt-6">
        <Suspense fallback={<IdVerificationWidget lang={lang} />}>
          <VerifyContent lang={lang} />
        </Suspense>
      </main>
      <Footer lang={lang} />
    </div>
  );
}
