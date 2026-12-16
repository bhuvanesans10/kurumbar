"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ShieldCheck, Lock, ArrowLeft } from "lucide-react";

export default function PrivacyPolicyPage() {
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
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-[#15803D]">
                DPDP Act 2023 Compliant
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#14532D]">
                {isTa ? "தனியுரிமைக் கொள்கை (Privacy Policy)" : "Privacy Policy"}
              </h1>
            </div>
          </div>

          <section className="space-y-2 text-sm text-[#334155] leading-relaxed">
            <h2 className="text-base font-extrabold text-[#14532D] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
              <span>{isTa ? "1. சேகரிக்கப்படும் தகவல்கள்" : "1. Information We Collect"}</span>
            </h2>
            <p>
              {isTa
                ? "தமிழ்நாடு குறும்பர் சமுதாய டிஜிட்டல் அடையாள அட்டை, திருமண வரன் பதிவு, வேலைவாய்ப்பு மற்றும் சமுதாய சந்தை சேவைகளுக்காக நீங்கள் விருப்பத்துடன் வழங்கும் பெயர், கைபேசி எண், மாவட்டம், குலம், புகைப்படம் மற்றும் ஜாதக ஆவணங்களை மட்டுமே சேகரிக்கிறோம்."
                : "We collect only the personal information you voluntarily provide for Digital Member ID registration, Matrimony profiles, Jobs, Marketplace listings, and Contact enquiries — including name, mobile number, district, kulam, profile photograph, and uploaded horoscope documents."}
            </p>
          </section>

          <section className="space-y-2 text-sm text-[#334155] leading-relaxed">
            <h2 className="text-base font-extrabold text-[#14532D]">
              {isTa ? "2. கைபேசி எண் & ஜாதகப் பாதுகாப்பு" : "2. Phone Masking & Horoscope Privacy"}
            </h2>
            <p>
              {isTa
                ? "திருமண வரன் பதிவுகளில் கைபேசி எண்கள் இயல்பாகவே மறைக்கப்பட்டிருக்கும் (எ.கா: 98653*****). பதிவேற்றப்பட்ட ஜாதகத்தை நிர்வாகம் சரிபார்த்து அங்கீகரித்த பின்னரே கைபேசி எண் வெளிப்படும். பொது அடையாள அட்டை QR சரிபார்ப்பில் கைபேசி எண், வீட்டு முகவரி மற்றும் ஆதார் விவரங்கள் ஒருபோதும் வெளியிடப்படாது."
                : "Matrimony contact numbers remain masked server-side (e.g. 98653*****) until Admin verifies and approves the uploaded horoscope. Public QR ID verification returns only non-sensitive identity details and never exposes mobile numbers, residential addresses, or Aadhaar data."}
            </p>
          </section>

          <section className="space-y-2 text-sm text-[#334155] leading-relaxed">
            <h2 className="text-base font-extrabold text-[#14532D]">
              {isTa ? "3. தரவு உரிமைகள் & நீக்கம்" : "3. Data Correction & Deletion Rights"}
            </h2>
            <p>
              {isTa
                ? "உங்கள் உறுப்பினர் பதிவு அல்லது வரன் விவரங்களைத் திருத்த அல்லது நிரந்தரமாக நீக்க support@kurumbar.org என்ற மின்னஞ்சல் வழியாகவோ அல்லது தொடர்பு படிவம் மூலமாகவோ கோரிக்கை விடுக்கலாம்."
                : "Under India's Digital Personal Data Protection (DPDP) Act 2023, you may request correction or permanent deletion of your profile data at any time by contacting support@kurumbar.org or submitting a request via our Contact section."}
            </p>
          </section>
        </div>
      </main>
      <Footer lang={lang} />
    </div>
  );
}
