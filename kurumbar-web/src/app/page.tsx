"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Briefcase,
  Building,
  Camera,
  Heart,
  Megaphone,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserCheck,
} from "lucide-react";
import SitePageShell from "@/components/SitePageShell";
import Hero from "@/components/Hero";
import ShopAdsSection from "@/components/ShopAdsSection";

const PORTAL_PAGES = [
  {
    href: "/about",
    icon: Building,
    titleTa: "எங்களை பற்றி & சரித்திரம்",
    titleEn: "About Us & History",
    descTa: "குறும்பர் சமுதாய வரலாறு, நோக்கம் மற்றும் மாநிலத் தலைமை.",
    descEn: "Heritage, mission, and community leadership across Tamil Nadu.",
  },
  {
    href: "/kulam",
    icon: Sparkles,
    titleTa: "குலமும் குலதெய்வமும் (84 / 166)",
    titleEn: "Kulam & Kuladeivam Directory",
    descTa: "84 குல வகைகள் மற்றும் 166 குலதெய்வ கோவில் விவரங்கள்.",
    descEn: "84 Kulam lineages and 166 sacred temple & Oor records.",
  },
  {
    href: "/register",
    icon: UserCheck,
    titleTa: "உறுப்பினர் பதிவு & டிஜிட்டல் அட்டை",
    titleEn: "Member Registry & ID Card",
    descTa: "QR குறியீட்டுடன் கூடிய அதிகாரப்பூர்வ டிஜிட்டல் உறுப்பினர் அட்டை.",
    descEn: "Register and download your QR-verified Digital Member ID.",
  },
  {
    href: "/matrimony",
    icon: Heart,
    titleTa: "குறும்பர் வரன் தேடல்",
    titleEn: "Verified Matrimony",
    descTa: "ராசி, நட்சத்திரம் மற்றும் A4 ஜாதக சுயவிவரத்துடன் வரன் பதிவு.",
    descEn: "Search verified brides & grooms with A4 horoscope biodata.",
  },
  {
    href: "/marketplace",
    icon: ShoppingBag,
    titleTa: "குறும்பாடு & கம்பளி சந்தை",
    titleEn: "Community Marketplace",
    descTa: "கம்பளி, கால்நடை, சிறுதானியங்கள் மற்றும் கைவினைப் பொருட்கள்.",
    descEn: "Handloom wool kambli, livestock, millets & local products.",
  },
  {
    href: "/advertisements",
    icon: Megaphone,
    titleTa: "கடை & பிராண்ட் விளம்பரங்கள்",
    titleEn: "Featured Shop & Brand Ads",
    descTa: "சமுதாய தொழில்முனைவோர் கடைகள் & சிறப்பு விளம்பரங்கள்.",
    descEn: "Featured shops, showrooms & trusted community brands.",
  },
  {
    href: "/jobs",
    icon: Briefcase,
    titleTa: "வேலைவாய்ப்பு மையம்",
    titleEn: "Jobs & Careers",
    descTa: "அரசு, தனியார் மற்றும் தொழில் பயிற்சி வேலை வாய்ப்புகள்.",
    descEn: "Government, private sector & apprenticeship openings.",
  },
  {
    href: "/news",
    icon: Bell,
    titleTa: "சமுதாய செய்திகள் & அறிவிப்புகள்",
    titleEn: "News & Announcements",
    descTa: "திருவிழாக்கள், கல்வி உதவித்தொகை மற்றும் மாநாட்டு செய்திகள்.",
    descEn: "Festivals, scholarships, welfare programs & meetings.",
  },
  {
    href: "/gallery",
    icon: Camera,
    titleTa: "புகைப்படத் தொகுப்பு",
    titleEn: "Cultural Photo Gallery",
    descTa: "நிகழ்வுகள், பாரம்பரியக் கலை மற்றும் மாநாட்டுப் புகைப்படங்கள்.",
    descEn: "Community celebrations, heritage events & gatherings.",
  },
  {
    href: "/verify",
    icon: ShieldCheck,
    titleTa: "அடையாள அட்டை சரிபார்ப்பு",
    titleEn: "Verify Member ID",
    descTa: "உறுப்பினர் எண்ணை உள்ளிட்டு உடனடி சரிபார்ப்பு செய்யுங்கள்.",
    descEn: "Instant public verification by Membership ID.",
  },
  {
    href: "/contact",
    icon: PhoneCall,
    titleTa: "தொடர்பு & உதவி மையம்",
    titleEn: "Contact & Support",
    descTa: "தலைமை அலுவலகம், மாவட்டக் கிளைகள் மற்றும் WhatsApp உதவி.",
    descEn: "Head office, district branches & WhatsApp helpdesk.",
  },
];

export default function HomePage() {
  return (
    <SitePageShell>
      {(lang) => {
        const isTa = lang === "ta";
        return (
          <>
            <Hero lang={lang} />

            {/* Dedicated Section Directory */}
            <section className="py-16 bg-[#FAFAF5] border-b border-[#E2E8F0]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="text-center max-w-2xl mx-auto space-y-2">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-[#DCFCE7] text-[#14532D] text-xs font-black uppercase tracking-wide">
                    {isTa ? "சமுதாய இணையதளப் பக்கங்கள்" : "All Community Sections"}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#14532D]">
                    {isTa
                      ? "ஒவ்வொரு சேவைக்கும் தனிப்பக்கங்கள்"
                      : "Explore Every Service Page"}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {PORTAL_PAGES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="group bg-white rounded-2xl p-5 border border-[#E2E8F0] hover:border-[#15803D] shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="w-11 h-11 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center group-hover:bg-[#15803D] group-hover:text-white transition-colors">
                            <Icon className="w-5 h-5" />
                          </div>
                          <h3 className="text-base font-black text-[#14532D]">
                            {isTa ? item.titleTa : item.titleEn}
                          </h3>
                          <p className="text-xs text-[#475569] leading-relaxed">
                            {isTa ? item.descTa : item.descEn}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                          <span>{isTa ? "பக்கத்திற்குச் செல்ல" : "Open Page"}</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Featured Brand & Shop Advertisements */}
            <ShopAdsSection lang={lang} />
          </>
        );
      }}
    </SitePageShell>
  );
}
