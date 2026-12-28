"use client";

import { use } from "react";
import SitePageShell from "@/components/SitePageShell";
import IdVerificationWidget from "@/components/IdVerificationWidget";

export default function VerifyMemberByIdPage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const { memberId } = use(params);
  const decodedId = decodeURIComponent(memberId || "").trim();

  return (
    <SitePageShell>
      {(lang) => (
        <div className="pt-6">
          <IdVerificationWidget lang={lang} initialMemberId={decodedId} />
        </div>
      )}
    </SitePageShell>
  );
}
