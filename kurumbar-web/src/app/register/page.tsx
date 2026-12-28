"use client";

import SitePageShell from "@/components/SitePageShell";
import MemberRegistration from "@/components/MemberRegistration";

export default function RegisterPage() {
  return (
    <SitePageShell>
      {(lang) => (
        <div className="pt-6">
          <MemberRegistration lang={lang} />
        </div>
      )}
    </SitePageShell>
  );
}
