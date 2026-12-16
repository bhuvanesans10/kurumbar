"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ShieldCheck, ExternalLink, ArrowLeft } from "lucide-react";

const ADMIN_CONSOLE_URL =
  process.env.NEXT_PUBLIC_ADMIN_URL?.trim() || "https://kurumbar-admin.vercel.app";

export default function AdminRedirectPage() {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.location.replace(ADMIN_CONSOLE_URL);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAF5] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#E2E8F0] shadow-xl p-8 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#14532D] border-2 border-[#FACC15] flex items-center justify-center shadow-md">
          <ShieldCheck className="w-8 h-8 text-[#FACC15]" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-black text-[#14532D]">
            அதிகாரப்பூர்வ நிர்வாக பலகை
          </h1>
          <p className="text-xs font-semibold text-[#475569]">
            Redirecting to Standalone Kurumbar Admin Console...
          </p>
        </div>
        <p className="text-xs text-[#64748B] leading-relaxed">
          பாதுகாப்புக் காரணங்களுக்காக நிர்வாகப் பலகை தனித்தனியாக இயக்கப்படுகிறது.
          தானாகத் திறக்கவில்லை எனில் கீழே உள்ள பொத்தானை அழுத்தவும்.
        </p>
        <div className="flex flex-col gap-2.5 pt-2">
          <a
            href={ADMIN_CONSOLE_URL}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold px-5 py-3 shadow-sm transition-colors"
          >
            <ExternalLink className="w-4 h-4 text-[#FACC15]" />
            <span>நிர்வாக பலகையைத் திறக்க (Open Admin Console)</span>
          </a>
          <Link
            href="/"
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#1E293B] text-xs font-bold px-5 py-2.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#15803D]" />
            <span>முகப்புப் பக்கத்திற்குத் திரும்புக (Back to Home)</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
