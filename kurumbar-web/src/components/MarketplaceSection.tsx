"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { SAMPLE_MARKETPLACE, TN_DISTRICTS_DATA } from "@/data/mockData";
import { fileToOptimizedDataUrl } from "@/lib/matrimonyBiodata";
import { getPublicApiBaseUrl } from "@/lib/apiConfig";
import { parseEncryptedResponse, secureApiFetch } from "@/lib/secureTransport";
import {
  ShoppingBag,
  PhoneCall,
  MapPin,
  PlusCircle,
  X,
  Upload,
  RotateCw,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Tag,
} from "lucide-react";

interface MarketplaceProps {
  lang: "ta" | "en";
}

type ApiProductCategory =
  | "LIVESTOCK"
  | "WOOL_RUGS"
  | "HONEY"
  | "MILLETS"
  | "HERBAL"
  | "HANDICRAFT"
  | "OTHER";

interface DisplayMarketItem {
  id: string;
  title: string;
  apiCategory: ApiProductCategory;
  priceText: string;
  price: number;
  sellerName: string;
  sellerMobile: string;
  district: string;
  location: string;
  imageUrl: string;
  description: string;
  inStock: boolean;
  verified: boolean;
}

const CATEGORY_META: Record<
  ApiProductCategory,
  { ta: string; en: string; group: "LIVESTOCK" | "HANDLOOM" | "FARM" | "OTHER" }
> = {
  LIVESTOCK: { ta: "செம்மறி & கால்நடை", en: "Livestock", group: "LIVESTOCK" },
  WOOL_RUGS: { ta: "கைத்தறி கம்பளி", en: "Wool Kambli", group: "HANDLOOM" },
  HANDICRAFT: { ta: "கைவினைப் பொருட்கள்", en: "Handicraft", group: "HANDLOOM" },
  HONEY: { ta: "மலைத்தேன்", en: "Forest Honey", group: "FARM" },
  MILLETS: { ta: "சிறுதானியங்கள்", en: "Millets", group: "FARM" },
  HERBAL: { ta: "மூலிகை பொருட்கள்", en: "Herbal", group: "FARM" },
  OTHER: { ta: "இதர பொருட்கள்", en: "Other", group: "OTHER" },
};

const INITIAL_MARKET: DisplayMarketItem[] = SAMPLE_MARKETPLACE.map((item) => ({
  id: item.id,
  title: item.title,
  apiCategory:
    item.category === "LIVESTOCK"
      ? "LIVESTOCK"
      : item.category === "HANDLOOM"
        ? "WOOL_RUGS"
        : item.category === "HANDICRAFTS"
          ? "HANDICRAFT"
          : "MILLETS",
  priceText: item.priceText,
  price: Number(item.priceText.replace(/[^\d]/g, "")) || 0,
  sellerName: item.sellerName,
  sellerMobile: item.sellerMobile,
  district: item.district,
  location: item.district,
  imageUrl: item.imageUrl,
  description: item.description,
  inStock: item.inStock,
  verified: true,
}));

export default function MarketplaceSection({ lang }: MarketplaceProps) {
  const isTa = lang === "ta";
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [items, setItems] = useState<DisplayMarketItem[]>(INITIAL_MARKET);

  // Post Product Modal State
  const [showPostModal, setShowPostModal] = useState<boolean>(false);
  const [isPosting, setIsPosting] = useState<boolean>(false);
  const [postError, setPostError] = useState<string>("");
  const [postSuccess, setPostSuccess] = useState<string>("");
  const [productForm, setProductForm] = useState<{
    titleTa: string;
    titleEn: string;
    category: ApiProductCategory;
    price: string;
    unit: string;
    sellerName: string;
    sellerPhone: string;
    sellerDistrict: string;
    location: string;
    descriptionTa: string;
    imageUrl: string;
  }>({
    titleTa: "",
    titleEn: "",
    category: "WOOL_RUGS",
    price: "",
    unit: "",
    sellerName: "",
    sellerPhone: "",
    sellerDistrict: "Salem (சேலம்)",
    location: "",
    descriptionTa: "",
    imageUrl: "",
  });

  useEffect(() => {
    const fetchMarket = async () => {
      try {
        const apiUrl = getPublicApiBaseUrl();
        const res = await secureApiFetch(`${apiUrl}/market?limit=50`);
        if (res.ok) {
          const data = await parseEncryptedResponse<{
            items?: Array<{
              id: string;
              titleTa: string;
              titleEn: string;
              category: string;
              price: number;
              unit?: string | null;
              sellerName: string;
              sellerPhone: string;
              sellerDistrict: string;
              location?: string | null;
              imageUrl?: string | null;
              descriptionTa?: string | null;
              descriptionEn?: string | null;
              status: string;
              isVerified: boolean;
            }>;
          }>(res);
          if (data.items && Array.isArray(data.items) && data.items.length > 0) {
            const mapped: DisplayMarketItem[] = data.items.map((m) => {
              const cat = (
                m.category in CATEGORY_META ? m.category : "OTHER"
              ) as ApiProductCategory;
              return {
                id: m.id,
                title: isTa ? m.titleTa : m.titleEn || m.titleTa,
                apiCategory: cat,
                priceText: `₹${m.price.toLocaleString("en-IN")}${m.unit ? ` (${m.unit})` : ""}`,
                price: m.price,
                sellerName: m.sellerName,
                sellerMobile: m.sellerPhone,
                district: m.sellerDistrict,
                location: m.location || m.sellerDistrict,
                imageUrl: m.imageUrl || "/images/realistic/wool_kambli.jpg",
                description:
                  (isTa
                    ? m.descriptionTa || m.descriptionEn
                    : m.descriptionEn || m.descriptionTa) || "",
                inStock: m.status === "ACTIVE",
                verified: m.isVerified,
              };
            });
            setItems(mapped);
          }
        }
      } catch {
        // fallback to SAMPLE_MARKETPLACE
      }
    };
    void fetchMarket();
  }, [isTa]);

  const handleImagePick = async (file: File | undefined) => {
    if (!file) return;
    setPostError("");
    try {
      const { dataUrl } = await fileToOptimizedDataUrl(file, {
        maxWidth: 960,
        maxHeight: 960,
        quality: 0.82,
        allowPdf: false,
      });
      setProductForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch (err) {
      setPostError(err instanceof Error ? err.message : "Unable to process image.");
    }
  };

  const handlePostProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPosting) return;
    setPostError("");

    const numericPrice = Number(productForm.price);
    if (!productForm.titleTa.trim() || !productForm.titleEn.trim()) {
      setPostError(
        isTa
          ? "தமிழ் மற்றும் ஆங்கிலப் பொருள் பெயரை உள்ளிடவும்."
          : "Please enter both Tamil and English product titles.",
      );
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setPostError(isTa ? "சரியான விலையை உள்ளிடவும்." : "Please enter a valid price.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(productForm.sellerPhone.trim())) {
      setPostError(
        isTa
          ? "சரியான 10 இலக்க விற்பனையாளர் கைபேசி எண்ணை உள்ளிடவும்."
          : "Please enter a valid 10-digit Indian mobile number.",
      );
      return;
    }

    setIsPosting(true);
    try {
      const apiUrl = getPublicApiBaseUrl();
      const res = await secureApiFetch(`${apiUrl}/market`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleTa: productForm.titleTa.trim(),
          titleEn: productForm.titleEn.trim(),
          category: productForm.category,
          price: Math.round(numericPrice),
          unit: productForm.unit.trim() || undefined,
          sellerName: productForm.sellerName.trim(),
          sellerPhone: productForm.sellerPhone.trim(),
          sellerDistrict: productForm.sellerDistrict.trim(),
          location: productForm.location.trim() || undefined,
          descriptionTa: productForm.descriptionTa.trim() || undefined,
          imageUrl: productForm.imageUrl || undefined,
        }),
      });

      if (!res.ok) {
        const errBody = await parseEncryptedResponse<{
          message?: string | string[];
        }>(res).catch(() => ({} as { message?: string | string[] }));
        setPostError(
          Array.isArray(errBody.message)
            ? errBody.message.join(", ")
            : errBody.message || "Failed to publish product.",
        );
        return;
      }

      const created = await parseEncryptedResponse<{
        id: string;
        titleTa: string;
        titleEn: string;
        category: ApiProductCategory;
        price: number;
        unit?: string | null;
        sellerName: string;
        sellerPhone: string;
        sellerDistrict: string;
        location?: string | null;
        imageUrl?: string | null;
        descriptionTa?: string | null;
        isVerified: boolean;
      }>(res);

      const newDisplay: DisplayMarketItem = {
        id: created.id,
        title: isTa ? created.titleTa : created.titleEn,
        apiCategory: created.category,
        priceText: `₹${created.price.toLocaleString("en-IN")}${created.unit ? ` (${created.unit})` : ""}`,
        price: created.price,
        sellerName: created.sellerName,
        sellerMobile: created.sellerPhone,
        district: created.sellerDistrict,
        location: created.location || created.sellerDistrict,
        imageUrl: created.imageUrl || "/images/realistic/wool_kambli.jpg",
        description: created.descriptionTa || "",
        inStock: true,
        verified: created.isVerified,
      };
      setItems((prev) => [newDisplay, ...prev]);
      setPostSuccess(
        isTa
          ? "உங்கள் பொருள் சந்தையில் வெற்றிகரமாக பதிவு செய்யப்பட்டது!"
          : "Your product has been listed in the marketplace!",
      );
      setShowPostModal(false);
      setProductForm({
        titleTa: "",
        titleEn: "",
        category: "WOOL_RUGS",
        price: "",
        unit: "",
        sellerName: "",
        sellerPhone: "",
        sellerDistrict: "Salem (சேலம்)",
        location: "",
        descriptionTa: "",
        imageUrl: "",
      });
    } catch {
      setPostError(
        isTa
          ? "சேவையகத்தை தொடர்பு கொள்ள முடியவில்லை. மீண்டும் முயற்சிக்கவும்."
          : "Unable to connect to the server. Please try again.",
      );
    } finally {
      setIsPosting(false);
    }
  };

  const filteredItems = items.filter((item) => {
    if (activeCategory === "ALL") return true;
    return item.apiCategory === activeCategory;
  });

  return (
    <section id="marketplace" className="py-16 lg:py-24 bg-white border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 bg-[#DCFCE7] text-[#14532D] text-xs font-bold px-3.5 py-1.5 rounded-full mb-3 border border-[#15803D]/20">
            <ShoppingBag className="w-4 h-4 text-[#15803D]" />
            <span>{isTa ? "குறும்பர் சமுதாய வணிக & கால்நடை சந்தை" : "Community Trade & Marketplace"}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-[#14532D] tracking-tight">
            {isTa ? "பாரம்பரிய கைத்தறி கம்பளி & நேரடி கால்நடை விற்பனை" : "Traditional Handloom Blankets & Livestock"}
          </h2>
          <p className="text-base text-[#475569] mt-3">
            {isTa
              ? "குறும்பர் விவசாய பெருமக்கள் மற்றும் கைத்தறி நெசவாளர்களிடம் இருந்து நேரடியாக தரமான செம்மறி ஆடுகள் மற்றும் தூய கம்பளிப் போர்வைகளை இடைத்தரகர் இன்றி வாங்குங்கள்."
              : "Buy directly from Kurumbar farmers and master weavers — pure native sheep, authentic handloom wool blankets (Kambli), and organic farm produce with zero middlemen markups."}
          </p>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => {
                setPostError("");
                setPostSuccess("");
                setShowPostModal(true);
              }}
              className="min-h-[44px] inline-flex items-center gap-2 bg-[#15803D] hover:bg-[#14532D] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#FACC15]" />
              <span>{isTa ? "பொருள் விற்பனைக்கு பதிவேற்றுக (Post Product)" : "List a Product for Sale"}</span>
            </button>
          </div>

          {postSuccess && (
            <div className="mt-4 inline-flex items-center gap-2 bg-[#DCFCE7] text-[#14532D] border border-[#15803D]/25 px-4 py-2 rounded-xl text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
              <span>{postSuccess}</span>
            </div>
          )}

          {/* Category Filter Pills (All 7 Backend Enums) */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            <button
              type="button"
              onClick={() => setActiveCategory("ALL")}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeCategory === "ALL"
                  ? "bg-[#15803D] text-white shadow-md"
                  : "bg-[#FAFAF5] text-[#475569] border border-[#E2E8F0] hover:bg-[#DCFCE7]/50"
              }`}
            >
              {isTa ? "அனைத்தும் (All)" : "All Items"}
            </button>
            {(Object.keys(CATEGORY_META) as ApiProductCategory[]).map((catKey) => {
              const meta = CATEGORY_META[catKey];
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => setActiveCategory(catKey)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeCategory === catKey
                      ? "bg-[#15803D] text-white shadow-md"
                      : "bg-[#FAFAF5] text-[#475569] border border-[#E2E8F0] hover:bg-[#DCFCE7]/50"
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>{isTa ? meta.ta : meta.en}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredItems.length === 0 ? (
            <div className="col-span-full text-center py-10 text-sm text-[#64748B]">
              {isTa
                ? "இந்த பிரிவில் தற்போது பொருட்கள் இல்லை."
                : "No products listed in this category yet."}
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl border border-[#E2E8F0] transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-56 w-full bg-[#FAFAF5] overflow-hidden">
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      unoptimized={item.imageUrl.startsWith("data:")}
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 bg-[#FACC15] text-[#14532D] text-xs font-black px-3 py-1 rounded-full shadow-xs">
                      {item.priceText}
                    </div>
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs text-[#15803D] text-[10px] font-bold px-2 py-0.5 rounded-full border border-white inline-flex items-center gap-1">
                      {item.verified && <ShieldCheck className="w-3 h-3" />}
                      <span>
                        {item.inStock
                          ? isTa
                            ? "கையிருப்பில்"
                            : "In Stock"
                          : isTa
                            ? "விற்பனையானது"
                            : "Sold"}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <span className="inline-block text-[10px] font-bold text-[#15803D] bg-[#DCFCE7] px-2 py-0.5 rounded-md">
                      {isTa
                        ? CATEGORY_META[item.apiCategory].ta
                        : CATEGORY_META[item.apiCategory].en}
                    </span>
                    <h4 className="font-bold text-sm text-[#14532D] leading-snug line-clamp-2">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                    <div className="pt-2 border-t border-[#E2E8F0] space-y-1.5 text-xs">
                      <div className="flex items-center gap-1.5 text-[#475569]">
                        <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                        <span className="font-medium">{item.district}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#1E293B]">
                        <span className="text-[11px] text-[#475569]">
                          {isTa ? "விற்பனையாளர்:" : "Seller:"}
                        </span>
                        <span className="font-semibold">{item.sellerName}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <a
                    href={`tel:${item.sellerMobile.replace(/\s+/g, "")}`}
                    className="min-h-[42px] w-full inline-flex items-center justify-center gap-2 bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-xs transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-[#FACC15]" />
                    <span>
                      {isTa ? "விற்பனையாளரை அழைக்க" : "Call Seller"} ({item.sellerMobile})
                    </span>
                  </a>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Notice on Direct Trading */}
        <div className="mt-12 bg-[#FAFAF5] rounded-2xl p-6 border border-[#E2E8F0] text-center max-w-3xl mx-auto">
          <p className="text-xs text-[#475569] leading-relaxed">
            <strong className="text-[#14532D]">நேரடி பரிவர்த்தனை விதிமுறை:</strong> குறும்பர் சமுதாய தளம் ஒரு தகவல் தொடர்பு பாலமாக மட்டுமே செயல்படுகிறது. விற்பனை அல்லது பொருட்களின் நேரடி பரிவர்த்தனை வாங்குபவருக்கும் விற்பனையாளருக்கும் இடையே மட்டுமே நடைபெறும்.
          </p>
        </div>

        {/* Post Product Modal */}
        {showPostModal && (
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#E2E8F0] my-auto">
              <div className="flex items-center justify-between px-6 py-4 bg-[#14532D] text-white shrink-0">
                <h3 className="font-black text-base">
                  {isTa ? "புதிய பொருள் விற்பனை பதிவு" : "List a Community Product"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  aria-label="Close post product modal"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form
                onSubmit={(e) => void handlePostProduct(e)}
                className="p-6 overflow-y-auto space-y-4 text-xs"
              >
                {postError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{postError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      பொருள் பெயர் (Tamil Title) *
                    </label>
                    <input
                      type="text"
                      required
                      value={productForm.titleTa}
                      onChange={(e) =>
                        setProductForm({ ...productForm, titleTa: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="தூய கைத்தறி கம்பளி"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      English Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={productForm.titleEn}
                      onChange={(e) =>
                        setProductForm({ ...productForm, titleEn: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="Handwoven Pure Wool Blanket"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      பிரிவு (Category) *
                    </label>
                    <select
                      value={productForm.category}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          category: e.target.value as ApiProductCategory,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white"
                    >
                      {(Object.keys(CATEGORY_META) as ApiProductCategory[]).map((k) => (
                        <option key={k} value={k}>
                          {CATEGORY_META[k].ta} ({CATEGORY_META[k].en})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-[#1E293B] mb-1">
                        விலை ₹ (Price) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={productForm.price}
                        onChange={(e) =>
                          setProductForm({ ...productForm, price: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                        placeholder="3200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#1E293B] mb-1">
                        அலகு (Unit)
                      </label>
                      <input
                        type="text"
                        value={productForm.unit}
                        onChange={(e) =>
                          setProductForm({ ...productForm, unit: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                        placeholder="1 Kg / Per Rug"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      விற்பனையாளர் பெயர் (Seller Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={productForm.sellerName}
                      onChange={(e) =>
                        setProductForm({ ...productForm, sellerName: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      கைபேசி எண் (10-digit Mobile) *
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      required
                      value={productForm.sellerPhone}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          sellerPhone: e.target.value.replace(/\D/g, ""),
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="9876543210"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      மாவட்டம் (District) *
                    </label>
                    <select
                      value={productForm.sellerDistrict}
                      onChange={(e) =>
                        setProductForm({ ...productForm, sellerDistrict: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white"
                    >
                      {Object.keys(TN_DISTRICTS_DATA).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      ஊர் / இடம் (Location)
                    </label>
                    <input
                      type="text"
                      value={productForm.location}
                      onChange={(e) =>
                        setProductForm({ ...productForm, location: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="மேச்சேரி"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    பொருள் விவரம் (Description)
                  </label>
                  <textarea
                    rows={2}
                    value={productForm.descriptionTa}
                    onChange={(e) =>
                      setProductForm({ ...productForm, descriptionTa: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    பொருள் புகைப்படம் (Product Photo - Optional)
                  </label>
                  <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-[#15803D]/50 bg-[#FAFAF5] cursor-pointer hover:bg-[#DCFCE7]/30">
                    <Upload className="w-4 h-4 text-[#15803D]" />
                    <span className="font-bold text-[#14532D]">
                      {productForm.imageUrl
                        ? isTa
                          ? "புகைப்படம் தேர்வு செய்யப்பட்டது (மாற்றவும்)"
                          : "Photo selected (Change)"
                        : isTa
                          ? "புகைப்படம் பதிவேற்றுக"
                          : "Upload Photo"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleImagePick(e.target.files?.[0])}
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPostModal(false)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-[#CBD5E1] font-bold text-[#1E293B] cursor-pointer"
                  >
                    {isTa ? "ரத்து" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={isPosting}
                    className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white font-bold cursor-pointer disabled:opacity-60"
                  >
                    {isPosting && <RotateCw className="w-4 h-4 animate-spin text-[#FACC15]" />}
                    <span>{isTa ? "சந்தையில் பதிவேற்று" : "Publish Product"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
