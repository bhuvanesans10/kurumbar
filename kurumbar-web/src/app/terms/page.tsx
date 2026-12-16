"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { FileText, ArrowLeft, ShieldCheck } from "lucide-react";

export default function TermsPage() {
  const [lang, setLang] = useState<"ta" | "en">("ta");
  const isTa = lang === "ta";

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF5]">
      <Header lang={lang} setLang={setLang} />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15803D] hover:underline mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isTa ? "முகப்புக்குத் திரும்புக" : "Back to Home"}</span>
        </Link>

        <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-md p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 border-b border-[#E2E8F0] pb-5">
            <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-[#15803D]">
                Kurumbar Community Governance
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#14532D]">
                {isTa ? "பயன்பாட்டு விதிமுறைகள் (Terms of Use)" : "Terms & Community Guidelines"}
              </h1>
            </div>
          </div>

          <section className="space-y-2 text-sm text-[#334155] leading-relaxed">
            <h2 className="text-base font-extrabold text-[#14532D] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
              <span>{isTa ? "1. உறுப்பினர் தகுதி & உண்மைத்தன்மை" : "1. Membership Authenticity"}</span>
            </h2>
            <p>
              {isTa
                ? "உறுப்பினர் பதிவில் வழங்கப்படும் அனைத்து தகவல்களும் உண்மையானவையாக இருக்க வேண்டும். தவறான தகவல்கள் அல்லது போலி ஆவணங்கள் கண்டறியப்பட்டால், எவ்வித முன்னறிவிப்புமின்றி பதிவு ரத்து செய்யப்படும்."
                : "All details submitted during member or matrimony registration must be genuine and accurate. Profiles containing false information or forged documents may be suspended or removed by community administrators."}
            </p>
          </section>

          <section className="space-y-2 text-sm text-[#334155] leading-relaxed">
            <h2 className="text-base font-extrabold text-[#14532D]">
              {isTa ? "2. நேரடி வணிகம் & திருமணப் பொறுப்பு" : "2. Direct Trade & Matrimony Responsibility"}
            </h2>
            <p>
              {isTa
                ? "குறும்பர் சமுதாய தளம் உறுப்பினர்களை இணைக்கும் தகவல் பாலமாக மட்டுமே செயல்படுகிறது. சந்தை பரிவர்த்தனைகள், வேலைவாய்ப்பு ஒப்பந்தங்கள் மற்றும் திருமண முடிவுகளுக்கு முன்னதாக இருதரப்பினரும் நேரடியாக விவரங்களைச் சரிபார்த்துக் கொள்ள வேண்டும்."
                : "The Kurumbar Community Platform operates strictly as a connecting directory. All marketplace transactions, employment offers, and matrimonial alliances should be independently verified directly between the participating families or parties."}
            </p>
          </section>

          <section className="space-y-2 text-sm text-[#334155] leading-relaxed">
            <h2 className="text-base font-extrabold text-[#14532D]">
              {isTa ? "3. தொடர்பு & புகார்" : "3. Support & Reporting"}
            </h2>
            <p>
              {isTa
                ? "தவறான பதிவுகள் அல்லது உதவி தேவைப்பட்டால் support@kurumbar.org என்ற முகவரியில் தொடர்பு கொள்ளவும்."
                : "To report misuse or request administrative support, please contact support@kurumbar.org."}
            </p>
          </section>
        </div>
      </main>
      <Footer lang={lang} />
    </div>
  );
}
