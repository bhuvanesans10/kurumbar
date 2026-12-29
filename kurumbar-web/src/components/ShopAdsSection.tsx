"use client";

import { useEffect, useState } from "react";
import { getPublicApiBaseUrl } from "@/lib/apiConfig";
import { parseEncryptedResponse, secureApiFetch } from "@/lib/secureTransport";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Megaphone,
  PhoneCall,
  Sparkles,
  Store,
} from "lucide-react";

interface ShopAdsSectionProps {
  lang: "ta" | "en";
}

interface ShopAdItem {
  id: string;
  shopName: string;
  businessType: string;
  businessDescription: string;
  shopLocation: string;
  shopAddress: string;
  mobileNumber: string;
  websiteUrl?: string | null;
  photos: string[];
  status: string;
}

function ShopAdCard({ ad, isTa }: { ad: ShopAdItem; isTa: boolean }) {
  const photos = ad.photos && ad.photos.length > 0 ? ad.photos : [];
  const [photoIndex, setPhotoIndex] = useState<number>(0);
  const currentPhoto = photos[photoIndex] ?? null;

  const nextPhoto = () => {
    if (photos.length <= 1) return;
    setPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const prevPhoto = () => {
    if (photos.length <= 1) return;
    setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  return (
    <article className="bg-white rounded-3xl border-2 border-[#E2E8F0] hover:border-[#15803D]/50 shadow-lg overflow-hidden transition-all duration-300 grid grid-cols-1 lg:grid-cols-12">
      {/* Large Shop Photo Showcase */}
      <div className="lg:col-span-6 bg-[#FAFAF5] border-b lg:border-b-0 lg:border-r border-[#E2E8F0] relative flex flex-col justify-between">
        {currentPhoto ? (
          <div className="relative flex-1 flex items-center justify-center bg-white p-2 sm:p-3 min-h-[280px] sm:min-h-[360px]">
            <img
              src={currentPhoto}
              alt={`${ad.shopName} - ${photoIndex + 1}`}
              className="w-full h-full max-h-[480px] object-contain rounded-2xl"
            />
          </div>
        ) : (
          <div className="w-full h-full min-h-[280px] sm:min-h-[360px] bg-gradient-to-br from-[#14532D] to-[#15803D] flex flex-col items-center justify-center text-white/90 p-6">
            <Store className="w-16 h-16 mb-3 text-[#FACC15]" />
            <span className="font-black text-lg text-center">{ad.shopName}</span>
          </div>
        )}

        {/* Photo Navigation Arrows */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevPhoto}
              aria-label="Previous shop photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={nextPhoto}
              aria-label="Next shop photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Thumbnail strip */}
            <div className="bg-[#F1F5F9] border-t border-[#E2E8F0] px-3 py-2 flex items-center gap-2 overflow-x-auto">
              {photos.map((photo, idx) => (
                <button
                  key={`${ad.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setPhotoIndex(idx)}
                  className={`w-14 h-10 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                    idx === photoIndex
                      ? "border-[#15803D] scale-105"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={photo}
                    alt={`${ad.shopName} thumb ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Advertisement Details */}
      <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FACC15] text-[#14532D] text-xs font-black shadow-2xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isTa ? "சிறப்பு விளம்பரம்" : "FEATURED AD"}</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#14532D] text-xs font-extrabold">
                {ad.businessType}
              </span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-[#14532D] leading-tight">
              {ad.shopName}
            </h3>
          </div>

          <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
            {ad.businessDescription}
          </p>

          <div className="bg-[#FAFAF5] border border-[#E2E8F0] rounded-2xl p-4 space-y-2">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-extrabold text-[#14532D]">
                  {ad.shopLocation}
                </p>
                <p className="text-xs sm:text-sm text-[#475569] mt-0.5 leading-relaxed">
                  {ad.shopAddress}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact & Website CTAs */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E2E8F0]">
          <a
            href={`tel:${ad.mobileNumber}`}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-sm font-extrabold shadow-sm transition-colors"
          >
            <PhoneCall className="w-4 h-4" />
            <span>
              {isTa ? `தொடர்பு: ${ad.mobileNumber}` : `Call: ${ad.mobileNumber}`}
            </span>
          </a>

          {ad.websiteUrl && (
            <a
              href={ad.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FEF9C3] hover:bg-[#FACC15] text-[#14532D] text-sm font-extrabold border border-[#FACC15] transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{isTa ? "இணையதளம் பார்க்க" : "Visit Website"}</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export default function ShopAdsSection({ lang }: ShopAdsSectionProps) {
  const isTa = lang === "ta";
  const [ads, setAds] = useState<ShopAdItem[]>([]);
  const [loaded, setLoaded] = useState<boolean>(false);

  useEffect(() => {
    const fetchAds = async () => {
      try {
        const apiUrl = getPublicApiBaseUrl();
        const res = await secureApiFetch(`${apiUrl}/ads`);
        if (res.ok) {
          const data = await parseEncryptedResponse<ShopAdItem[]>(res);
          if (Array.isArray(data)) {
            setAds(data);
          }
        }
      } catch {
        // ignore network errors silently
      } finally {
        setLoaded(true);
      }
    };
    void fetchAds();
  }, []);

  return (
    <section
      id="advertisements"
      className="py-16 sm:py-20 bg-gradient-to-b from-[#FAFAF5] via-[#DCFCE7]/30 to-[#FAFAF5] border-y border-[#E2E8F0]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#DCFCE7] text-[#14532D] text-xs font-black tracking-wide uppercase border border-[#15803D]/20">
              <Megaphone className="w-3.5 h-3.5 text-[#15803D]" />
              <span>
                {isTa
                  ? "சமுதாய வணிக & பிராண்ட் விளம்பரங்கள்"
                  : "Featured Brand & Shop Advertisements"}
              </span>
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#14532D]">
              {isTa
                ? "நமது சமுதாய கடைகள் & பிராண்டுகள்"
                : "Community Shops & Featured Brands"}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
              {isTa
                ? "நமது சமுதாய தொழில்முனைவோர் மற்றும் நம்பகமான பிராண்டுகளின் சிறப்பு கடை விளம்பரங்கள்."
                : "Explore verified local shops, brands, and businesses promoted by the Kurumbar community."}
            </p>
          </div>
        </div>

        {ads.length > 0 ? (
          <div className="space-y-8">
            {ads.map((ad) => (
              <ShopAdCard key={ad.id} ad={ad} isTa={isTa} />
            ))}
          </div>
        ) : loaded ? (
          <div className="rounded-3xl border-2 border-dashed border-[#15803D]/30 bg-white p-8 sm:p-10 text-center space-y-3">
            <Megaphone className="w-10 h-10 text-[#15803D] mx-auto" />
            <h3 className="text-lg font-black text-[#14532D]">
              {isTa
                ? "உங்கள் கடை அல்லது பிராண்டை இங்கு விளம்பரப்படுத்துங்கள்"
                : "Advertise Your Shop or Brand Here"}
            </h3>
            <p className="text-sm text-[#475569] max-w-xl mx-auto">
              {isTa
                ? "நிர்வாகப் பலகை (Admin Dashboard) மூலம் சேர்க்கப்படும் கடைப் புகைப்படங்கள் மற்றும் வணிக விவரங்கள் இங்கு பெரிய விளம்பரமாகத் தோன்றும்."
                : "Shop photos, business details, location, and contact links added in the Admin Dashboard appear here as featured advertisements."}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
