"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import SitePageShell from "@/components/SitePageShell";
import IdVerificationWidget from "@/components/IdVerificationWidget";

function VerifyContent({ lang }: { lang: "ta" | "en" }) {
  const searchParams = useSearchParams();
  const idParam =
    searchParams.get("id") || searchParams.get("membershipId") || undefined;
  return <IdVerificationWidget lang={lang} initialMemberId={idParam} />;
}

export default function VerifyPage() {
  return (
    <SitePageShell>
      {(lang) => (
        <div className="pt-6">
          <Suspense fallback={<IdVerificationWidget lang={lang} />}>
            <VerifyContent lang={lang} />
          </Suspense>
        </div>
      )}
    </SitePageShell>
  );
}
