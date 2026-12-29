"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { SAMPLE_NEWS } from "@/data/mockData";
import { getPublicApiBaseUrl } from "@/lib/apiConfig";
import { parseEncryptedResponse, secureApiFetch } from "@/lib/secureTransport";
import {
  Bell,
  Calendar,
  ArrowRight,
  MapPin,
  X,
} from "lucide-react";

interface NewsProps {
  lang: "ta" | "en";
}

type NewsCategoryKey = "FESTIVAL" | "SCHOLARSHIP" | "MEETING" | "WELFARE" | "GENERAL";

interface DisplayNewsItem {
  id: string;
  title: string;
  category: NewsCategoryKey;
  date: string;
  location?: string;
  summary: string;
  content: string;
  imageUrl: string;
}

const CATEGORY_LABELS: Record<NewsCategoryKey, { ta: string; en: string }> = {
  FESTIVAL: { ta: "கோவில் திருவிழா", en: "Temple Festival" },
  SCHOLARSHIP: { ta: "கல்வி உதவித்தொகை", en: "Scholarship" },
  MEETING: { ta: "சமுதாய மாநாடு", en: "Community Meet" },
  WELFARE: { ta: "நலத்திட்டம்", en: "Welfare Scheme" },
  GENERAL: { ta: "பொது அறிவிப்பு", en: "Announcement" },
};

const INITIAL_NEWS: DisplayNewsItem[] = SAMPLE_NEWS.map((item) => ({
  id: item.id,
  title: item.title,
  category: item.category as NewsCategoryKey,
  date: item.date,
  summary: item.summary,
  content: item.summary,
  imageUrl: item.imageUrl,
}));

export default function NewsSection({ lang }: NewsProps) {
  const isTa = lang === "ta";
  const [news, setNews] = useState<DisplayNewsItem[]>(INITIAL_NEWS);
  const [selectedArticle, setSelectedArticle] = useState<DisplayNewsItem | null>(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const apiUrl = getPublicApiBaseUrl();
        const res = await secureApiFetch(`${apiUrl}/news?limit=50`);
        if (res.ok) {
          const data = await parseEncryptedResponse<{
            items?: Array<{
              id: string;
              titleTa: string;
              titleEn?: string | null;
              category: string;
              eventDate?: string | null;
              eventLocation?: string | null;
              createdAt: string;
              summaryTa: string;
              summaryEn?: string | null;
              content?: string | null;
              imageUrl?: string | null;
            }>;
          }>(res);
          if (data.items && Array.isArray(data.items) && data.items.length > 0) {
            const mapped: DisplayNewsItem[] = data.items.map((n) => {
              const cat = (
                n.category in CATEGORY_LABELS ? n.category : "GENERAL"
              ) as NewsCategoryKey;
              const summaryText = isTa ? n.summaryTa : n.summaryEn || n.summaryTa;
              return {
                id: n.id,
                title: isTa ? n.titleTa : n.titleEn || n.titleTa,
                category: cat,
                date:
                  n.eventDate ||
                  new Date(n.createdAt).toLocaleDateString(isTa ? "ta-IN" : "en-IN"),
                location: n.eventLocation || undefined,
                summary: summaryText,
                content: n.content || summaryText,
                imageUrl: n.imageUrl || "/images/realistic/temple_gopuram.jpg",
              };
            });
            setNews(mapped);
          }
        }
      } catch {
        // fallback to SAMPLE_NEWS
      }
    };
    void fetchNews();
  }, [isTa]);

  return (
    <section id="news" className="py-16 lg:py-24 bg-white border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 bg-[#DCFCE7] text-[#14532D] text-xs font-bold px-3.5 py-1.5 rounded-full mb-3 border border-[#15803D]/20">
            <Bell className="w-4 h-4 text-[#15803D]" />
            <span>{isTa ? "சமுதாய நிகழ்வுகள் & அறிவிப்புகள்" : "Community News & Updates"}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-[#14532D] tracking-tight">
            {isTa ? "சமீபத்திய சமுதாய செய்திகள்" : "Latest Announcements & Events"}
          </h2>
          <p className="text-base text-[#475569] mt-3">
            {isTa
              ? "கோவில் கும்பாபிஷேக திருவிழாக்கள், மாணவர் கல்வி உதவித்தொகை திட்டங்கள் மற்றும் தமிழ்நாடு மாநில அளவிலான சமுதாய அறிவிப்புகள்."
              : "Stay informed on temple consecrations, education welfare drives, and state-wide community gatherings."}
          </p>
        </div>

        {/* News Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {news.map((item) => {
            const catMeta = CATEGORY_LABELS[item.category] ?? CATEGORY_LABELS.GENERAL;
            return (
              <article
                key={item.id}
                className="bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl border border-[#E2E8F0] transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-52 w-full bg-[#FAFAF5] overflow-hidden">
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      unoptimized={item.imageUrl.startsWith("data:")}
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 bg-[#14532D] text-[#FACC15] text-[10px] font-bold px-3 py-1 rounded-full">
                      {isTa ? catMeta.ta : catMeta.en}
                    </div>
                  </div>

                  <div className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#15803D]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>{item.date}</span>
                      </span>
                      {item.location && (
                        <span className="inline-flex items-center gap-1 text-[#475569]">
                          <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                          <span className="line-clamp-1">{item.location}</span>
                        </span>
                      )}
                    </div>
                    <h4 className="font-extrabold text-base text-[#14532D] leading-snug group-hover:text-[#15803D] transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[#475569] leading-relaxed line-clamp-3">
                      {item.summary}
                    </p>
                  </div>
                </div>

                <div className="p-6 pt-0">
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(item)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-bold text-[#15803D] hover:text-[#14532D] group-hover:gap-2.5 transition-all cursor-pointer"
                  >
                    <span>{isTa ? "முழு விவரம் வாசிக்க" : "Read Full Details"}</span>
                    <ArrowRight className="w-4 h-4 text-[#FACC15]" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Full Article Detail Modal */}
        {selectedArticle && (
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#E2E8F0] my-auto">
              <div className="relative h-56 w-full bg-[#14532D] shrink-0">
                <Image
                  src={selectedArticle.imageUrl}
                  alt={selectedArticle.title}
                  fill
                  unoptimized={selectedArticle.imageUrl.startsWith("data:")}
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  aria-label="Close news detail"
                  className="absolute top-3 right-3 w-10 h-10 rounded-xl bg-black/50 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <span className="inline-block bg-[#FACC15] text-[#14532D] text-[10px] font-black px-2.5 py-0.5 rounded-full mb-2">
                    {isTa
                      ? CATEGORY_LABELS[selectedArticle.category].ta
                      : CATEGORY_LABELS[selectedArticle.category].en}
                  </span>
                  <h3 className="text-lg sm:text-xl font-black leading-snug">
                    {selectedArticle.title}
                  </h3>
                </div>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-sm text-[#334155]">
                <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#15803D] pb-3 border-b border-[#E2E8F0]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    <span>{selectedArticle.date}</span>
                  </span>
                  {selectedArticle.location && (
                    <span className="inline-flex items-center gap-1.5 text-[#14532D]">
                      <MapPin className="w-4 h-4 text-[#15803D]" />
                      <span>{selectedArticle.location}</span>
                    </span>
                  )}
                </div>

                <p className="font-semibold text-[#14532D] leading-relaxed">
                  {selectedArticle.summary}
                </p>

                {selectedArticle.content &&
                  selectedArticle.content !== selectedArticle.summary && (
                    <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                      {selectedArticle.content}
                    </p>
                  )}
              </div>

              <div className="px-6 py-4 bg-[#FAFAF5] border-t border-[#E2E8F0] flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold cursor-pointer"
                >
                  {isTa ? "மூடுக (Close)" : "Close"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
