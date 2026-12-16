"use client";

import { useEffect, useRef, useState } from "react";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Heart,
  Lock,
  MapPin,
  PhoneCall,
  PlusCircle,
  Printer,
  RotateCw,
  Search,
  ShieldCheck,
  Upload,
  User,
  UserRound,
  Users,
  X,
} from "lucide-react";
import {
  MatrimonyBiodataProfile,
  fileToOptimizedDataUrl,
  formatTamilShortDate,
  getDisplayPhone,
} from "@/lib/matrimonyBiodata";
import MatrimonyBiodataSheet from "./MatrimonyBiodataSheet";
import MatrimonyRegistrationModal from "./MatrimonyRegistrationModal";

interface MatrimonyProps {
  lang: "ta" | "en";
}

const FALLBACK_MATRIMONY_PROFILES: MatrimonyBiodataProfile[] = [
  {
    id: "KMP-M-101",
    profileId: "KMP-M-101",
    nameTa: "சு. ஆனந்தகுமார்",
    nameEn: "S. Anandhakumar",
    gender: "MALE",
    age: 28,
    dob: "14.05.1998",
    birthTime: "06:45 AM",
    height: "5.9 ft",
    education: "B.Tech Information Technology",
    profession: "Senior Software Engineer (TCS, Chennai)",
    income: "1,15,000/-",
    kulam: "செல்ல குலம் (Chella Kulam)",
    subKulam: "பெரியான குலம்",
    kuladeivam: "ஸ்ரீ வீரப்பத்திர சுவாமி — அந்தியூர்",
    raasi: "ரிஷபம்",
    nakshatram: "ரோகிணி",
    lagnam: "மிதுனம்",
    dosham: "இல்லை",
    siblings: "ஒரு இளைய சகோதரி (திருமணமானவர்)",
    district: "ஈரோடு (Erode)",
    city: "அந்தியூர்",
    fatherName: "கே. சுப்பிரமணியன் (விவசாயம்)",
    motherName: "சு. சாந்தி (இல்லத்தரசி)",
    contactPhone: "9443212345",
    maskedPhone: "94432*****",
    isPhoneVisible: true,
    hasHoroscope: true,
    photoUrl: "/images/realistic/groom_karthikeyan.jpg",
    horoscopeDate: "15.10.2025",
    horoscopeUrl: "/images/realistic/temple_heritage.jpg",
    horoscopeFileName: "anandhakumar_jathagam.jpg",
    rasiChart: ["", "சூ பு", "சந் சு", "ல", "", "ரா", "", "சனி", "", "", "குரு", "செ கே"],
    navamsamChart: ["", "குரு", "ல சந்", "", "சூ", "", "பு", "செ", "சனி", "", "ரா", "சு கே"],
    expectations: "குடும்ப பாங்கான, பட்டதாரி குறும்பர் சமுதாய மணமகள் தேவை.",
    status: "APPROVED",
    approvedAt: "2025-10-16T09:00:00Z",
  },
  {
    id: "KMP-F-102",
    profileId: "KMP-F-102",
    nameTa: "ஆர். பவித்ரா",
    nameEn: "R. Pavithra",
    gender: "FEMALE",
    age: 25,
    dob: "22.09.2001",
    birthTime: "10:20 AM",
    height: "5.4 ft",
    education: "M.Sc Mathematics, B.Ed",
    profession: "அரசு உதவிபெறும் பள்ளி ஆசிரியை",
    income: "42,000/-",
    kulam: "அத்தி குலம் (Athi Kulam)",
    subKulam: "காடை குலம்",
    kuladeivam: "ஸ்ரீ பீரேஸ்வர சுவாமி — மேட்டூர்",
    raasi: "துலாம்",
    nakshatram: "சுவாதி",
    lagnam: "விருச்சிகம்",
    dosham: "இல்லை",
    siblings: "மூத்த சகோதரர்",
    district: "சேலம் (Salem)",
    city: "மேட்டூர்",
    fatherName: "எம். ராமசாமி (தொழிலதிபர்)",
    motherName: "ரா. கமலா",
    contactPhone: "9842154321",
    maskedPhone: "98421*****",
    isPhoneVisible: true,
    hasHoroscope: true,
    photoUrl: "/images/realistic/bride_priyadarshini.jpg",
    horoscopeDate: "18.10.2025",
    horoscopeUrl: "/images/realistic/temple_heritage.jpg",
    horoscopeFileName: "pavithra_jathagam.jpg",
    rasiChart: ["", "", "சனி", "குரு ரா", "", "சு", "சூ பு", "சந்", "ல", "செ கே", "", ""],
    navamsamChart: ["", "ரா", "", "சூ", "குரு", "சந்", "", "ல சு", "பு", "சனி", "செ கே", ""],
    expectations: "நல்ல பழக்கவழக்கம் உள்ள குறும்பர் சமுதாய வரன் தேவை.",
    status: "APPROVED",
    approvedAt: "2025-10-19T10:30:00Z",
  },
  {
    id: "KMP-M-103",
    profileId: "KMP-M-103",
    nameTa: "கே. சக்திவேல்",
    nameEn: "K. Sakthivel",
    gender: "MALE",
    age: 30,
    dob: "18.02.1996",
    birthTime: "04:10 PM",
    height: "5.11 ft",
    education: "M.B.B.S, M.D (General Medicine)",
    profession: "மருத்துவர் (Govt Medical College Hospital)",
    income: "1,50,000/-",
    kulam: "மன்னாடியார் குலம் (Mannadiyar)",
    subKulam: "கோனார் குலம்",
    kuladeivam: "ஸ்ரீ வீரபத்திரசாமி தொட்டம்மாள் — பூச்சியூர்",
    raasi: "மகரம்",
    nakshatram: "திருவோணம்",
    lagnam: "கடகம்",
    dosham: "இல்லை",
    siblings: "தங்கை (B.E)",
    district: "கோயம்புத்தூர் (Coimbatore)",
    city: "பொள்ளாச்சி",
    fatherName: "எஸ். கிருஷ்ணன் (ஓய்வுபெற்ற ஆசிரியர்)",
    motherName: "கி. சரஸ்வதி",
    contactPhone: "9789012345",
    maskedPhone: "97890*****",
    isPhoneVisible: true,
    hasHoroscope: true,
    photoUrl: "/images/realistic/groom_dinesh.jpg",
    horoscopeDate: "20.10.2025",
    horoscopeUrl: "/images/realistic/temple_heritage.jpg",
    horoscopeFileName: "sakthivel_jathagam.jpg",
    rasiChart: ["சு கே", "", "", "", "ல", "", "ரா", "", "", "குரு", "சந் பு", "சூ செ சனி"],
    navamsamChart: ["சனி", "", "சு", "ரா", "ல", "", "பு", "", "குரு", "கே", "சந்", "சூ செ"],
    expectations: "மருத்துவர் அல்லது உயர் கல்வி பயின்ற மணமகள்.",
    status: "APPROVED",
    approvedAt: "2025-10-21T11:00:00Z",
  },
  {
    id: "KMP-M-105",
    profileId: "KMP-M-105",
    nameTa: "Dr. மனோஜ் V",
    nameEn: "Dr. Manoj V",
    gender: "MALE",
    age: 27,
    dob: "13.11.1998",
    birthTime: "01:35 AM",
    height: "5.6 ft",
    education: "MASTER IN PHYSIOTHERAPY (MPT)",
    profession: "OWN CLINIC AT NARASIMHANAICKENPALAYAM, COIMBATORE",
    income: "1,00,000/-",
    kulam: "வேப்பங்குளம் (Veppankulam)",
    subKulam: null,
    kuladeivam: "ஸ்ரீ வீரப்பத்திர சுவாமி",
    raasi: "சிம்மம்",
    nakshatram: "பூரம்",
    lagnam: "சிம்மம்",
    dosham: "இல்லை",
    siblings: "மூத்த சகோதரி",
    district: "கோயம்புத்தூர் (Coimbatore)",
    city: "கோயம்புத்தூர்",
    fatherName: "S. விவேகானந்தன்",
    motherName: "V. நிர்மலா",
    contactPhone: "98653*****",
    maskedPhone: "98653*****",
    isPhoneVisible: false,
    hasHoroscope: true,
    photoUrl: "/images/realistic/groom_anandhakumar.jpg",
    horoscopeDate: "12.10.2025",
    horoscopeUrl: "/images/realistic/temple_heritage.jpg",
    horoscopeFileName: "manoj_jathagam.jpg",
    rasiChart: ["", "சனி", "", "", "", "ல சந் செ ரா", "", "சூ சு", "பு", "", "", "குரு கே"],
    navamsamChart: ["", "ரா", "சூ குரு சனி", "சு", "", "ல", "சந்", "கே", "", "பு செ", "", ""],
    expectations: "நல்ல குடும்ப பாங்கான பட்டதாரி மணமகள் தேவை.",
    status: "PENDING",
    approvedAt: null,
  },
];

export default function MatrimonySection({ lang }: MatrimonyProps) {
  const isTa = lang === "ta";
  const [filterGender, setFilterGender] = useState<"ALL" | "MALE" | "FEMALE">(
    "ALL",
  );
  const [profiles, setProfiles] = useState<MatrimonyBiodataProfile[]>(
    FALLBACK_MATRIMONY_PROFILES,
  );
  const [selectedProfile, setSelectedProfile] =
    useState<MatrimonyBiodataProfile | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState<boolean>(false);

  // Profile ID lookup for status check / horoscope upload / A4 print
  const [lookupId, setLookupId] = useState<string>("");
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);
  const [lookupError, setLookupError] = useState<string>("");

  // Inline horoscope upload on pending selected profile
  const [uploadingHoroscope, setUploadingHoroscope] = useState<boolean>(false);
  const [loadingProfileDetail, setLoadingProfileDetail] = useState<boolean>(false);
  const [ownerVerifyPhone, setOwnerVerifyPhone] = useState<string>("");
  const [horoscopeToast, setHoroscopeToast] = useState<string>("");
  const horoscopeInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const fetchMatrimony = async () => {
      try {
        const apiUrl = (
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005/api"
        ).replace(/\/+$/, "");
        const res = await fetch(`${apiUrl}/matrimony?limit=50`);
        if (res.ok) {
          const data = (await res.json()) as {
            items?: MatrimonyBiodataProfile[];
          };
          if (data.items && Array.isArray(data.items) && data.items.length > 0) {
            setProfiles(data.items);
          }
        }
      } catch (err) {
        console.warn("Live API matrimony fetch failed, using fallback:", err);
      }
    };
    void fetchMatrimony();
  }, []);

  const handleSelectProfile = async (profile: MatrimonyBiodataProfile) => {
    setHoroscopeToast("");
    setOwnerVerifyPhone("");
    setSelectedProfile(profile);
    // List endpoint omits heavy base64 horoscopeUrl; fetch full profile detail on modal open
    if (profile.hasHoroscope && !profile.horoscopeUrl) {
      setLoadingProfileDetail(true);
      try {
        const apiUrl = (
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005/api"
        ).replace(/\/+$/, "");
        const res = await fetch(
          `${apiUrl}/matrimony/${encodeURIComponent(profile.id)}`,
        );
        if (res.ok) {
          const full = (await res.json()) as MatrimonyBiodataProfile;
          setSelectedProfile(full);
          setProfiles((prev) =>
            prev.map((item) => (item.id === full.id ? full : item)),
          );
        }
      } catch (err) {
        console.warn("Unable to load full matrimony detail:", err);
      } finally {
        setLoadingProfileDetail(false);
      }
    }
  };

  const filteredProfiles = profiles.filter((p) => {
    if (filterGender === "ALL") return true;
    return p.gender === filterGender;
  });

  const handleLookupProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupId.trim();
    if (!cleaned) return;

    setLookupError("");
    setLookupLoading(true);
    try {
      const apiUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005/api";
      const res = await fetch(
        `${apiUrl}/matrimony/lookup/${encodeURIComponent(cleaned)}`,
      );
      if (res.ok) {
        const found = (await res.json()) as MatrimonyBiodataProfile;
        setSelectedProfile(found);
        return;
      }
      // Fallback to locally loaded list
      const localMatch = profiles.find(
        (p) => p.profileId.toLowerCase() === cleaned.toLowerCase(),
      );
      if (localMatch) {
        setSelectedProfile(localMatch);
        return;
      }
      setLookupError(
        isTa
          ? `"${cleaned}" என்ற பதிவு எண் கிடைக்கவில்லை.`
          : `Profile ID "${cleaned}" was not found.`,
      );
    } catch {
      const localMatch = profiles.find(
        (p) => p.profileId.toLowerCase() === cleaned.toLowerCase(),
      );
      if (localMatch) {
        setSelectedProfile(localMatch);
      } else {
        setLookupError(
          isTa
            ? `"${cleaned}" பதிவு எண்ணை சரிபார்க்கவும்.`
            : `Could not locate profile "${cleaned}".`,
        );
      }
    } finally {
      setLookupLoading(false);
    }
  };

  const handleReplaceHoroscopeFile = async (file: File | undefined) => {
    if (!file || !selectedProfile) return;
    const cleanedPhone = ownerVerifyPhone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanedPhone)) {
      setHoroscopeToast(
        isTa
          ? "ஜாதகத்தை மாற்ற, பதிவு செய்த 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்."
          : "Please enter the registered 10-digit contact phone number before uploading.",
      );
      if (horoscopeInputRef.current) horoscopeInputRef.current.value = "";
      return;
    }

    setUploadingHoroscope(true);
    setHoroscopeToast("");

    try {
      const { dataUrl, fileName } = await fileToOptimizedDataUrl(file, {
        maxWidth: 1400,
        maxHeight: 1900,
        quality: 0.85,
        allowPdf: true,
      });

      const todayFormatted = formatTamilShortDate(null);
      const apiUrl = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005/api"
      ).replace(/\/+$/, "");
      const res = await fetch(
        `${apiUrl}/matrimony/${encodeURIComponent(selectedProfile.id)}/horoscope`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contactPhone: cleanedPhone,
            horoscopeUrl: dataUrl,
            horoscopeFileName: fileName,
            horoscopeDate: selectedProfile.horoscopeDate || todayFormatted,
          }),
        },
      );

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          message?: string | string[];
        };
        const msg = Array.isArray(errBody.message)
          ? errBody.message.join(", ")
          : errBody.message;
        setHoroscopeToast(
          msg ||
            (isTa
              ? "கைபேசி எண் பொருந்தவில்லை அல்லது பதிவேற்றம் தோல்வியடைந்தது."
              : "Contact phone verification failed or horoscope upload was rejected."),
        );
        return;
      }

      const updated = (await res.json()) as MatrimonyBiodataProfile;
      setSelectedProfile(updated);
      setProfiles((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setHoroscopeToast(
        isTa
          ? "ஜாதகம் வெற்றிகரமாக பதிவேற்றப்பட்டது! நிர்வாகம் அங்கீகரித்ததும் போன் எண் வெளியிடப்படும்."
          : "Horoscope uploaded! Full phone number will unlock once Admin approves.",
      );
    } catch (err) {
      setHoroscopeToast(
        err instanceof Error
          ? err.message
          : "ஜாதகத்தை பதிவேற்ற முடியவில்லை.",
      );
    } finally {
      setUploadingHoroscope(false);
      if (horoscopeInputRef.current) {
        horoscopeInputRef.current.value = "";
      }
    }
  };

  return (
    <section
      id="matrimony"
      className="py-16 lg:py-24 bg-[#FAFAF5] border-b border-[#E2E8F0]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 bg-[#DCFCE7] text-[#14532D] text-xs font-bold px-3.5 py-1.5 rounded-full mb-3 border border-[#15803D]/20">
            <Heart className="w-4 h-4 text-[#15803D]" />
            <span>
              {isTa
                ? "குறும்பர் திருமண தகவல் மையம் • A4 ஜாதக சுயவிவரம்"
                : "Kurumbar Matrimony Service • A4 Biodata"}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-[#14532D] tracking-tight">
            {isTa
              ? "சரிபார்க்கப்பட்ட சமுதாய வரன்கள் & ஜாதகம்"
              : "Verified Matrimonial Alliances & Horoscopes"}
          </h2>
          <p className="text-base text-[#475569] mt-3">
            {isTa
              ? "வரன் விவரங்கள், பதவி மற்றும் ஜாதகத்தை பதிவேற்றி A4 வடிவில் பிரிண்ட் / டவுன்லோட் செய்யுங்கள். நிர்வாக அங்கீகாரத்திற்கு பின்னரே கைபேசி எண் வெளியிடப்படும்."
              : "Register profile details, designation, and horoscope to print or download exact A4 biodata sheets. Contact phone numbers stay masked until Admin approves the uploaded horoscope."}
          </p>

          {/* Primary Actions + Filter Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={() => setShowRegisterModal(true)}
              className="min-h-[44px] inline-flex items-center gap-2 bg-[#15803D] hover:bg-[#14532D] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#FACC15]" />
              <span>
                {isTa
                  ? "புதிய வரன் & ஜாதகம் பதிவு செய்க"
                  : "Register Profile & Horoscope"}
              </span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterGender("ALL")}
                className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterGender === "ALL"
                    ? "bg-[#14532D] text-white shadow-sm"
                    : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-[#DCFCE7]/40"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{isTa ? "அனைத்தும்" : "All"}</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterGender("MALE")}
                className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterGender === "MALE"
                    ? "bg-[#14532D] text-white shadow-sm"
                    : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-[#DCFCE7]/40"
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>{isTa ? "மணமகன்" : "Grooms"}</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterGender("FEMALE")}
                className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterGender === "FEMALE"
                    ? "bg-[#14532D] text-white shadow-sm"
                    : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-[#DCFCE7]/40"
                }`}
              >
                <UserRound className="w-3.5 h-3.5" />
                <span>{isTa ? "மணமகள்" : "Brides"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Profile Lookup Bar (Track Approval / Upload Horoscope / Print A4) */}
        <div className="max-w-2xl mx-auto mb-10 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-4">
          <form
            onSubmit={(e) => void handleLookupProfile(e)}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
              <input
                type="text"
                value={lookupId}
                onChange={(e) => {
                  setLookupId(e.target.value);
                  if (lookupError) setLookupError("");
                }}
                placeholder={
                  isTa
                    ? "பதிவு எண் உள்ளிட்டு A4 ஜாதகம் காண்க / பதிவேற்றவும் (எ.கா. KMP-M-105)"
                    : "Enter Profile ID to check status, upload horoscope & print A4 (e.g. KMP-M-105)"
                }
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-xs sm:text-sm font-medium outline-hidden"
              />
            </div>
            <button
              type="submit"
              disabled={lookupLoading}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#14532D] text-xs font-black transition-colors cursor-pointer disabled:opacity-60 shrink-0"
            >
              {lookupLoading ? (
                <RotateCw className="w-4 h-4 animate-spin" />
              ) : (
                <Printer className="w-4 h-4" />
              )}
              <span>{isTa ? "A4 ஜாதகம் காண்க" : "Lookup A4 Biodata"}</span>
            </button>
          </form>
          {lookupError && (
            <p className="text-xs font-bold text-red-600 mt-2">{lookupError}</p>
          )}
        </div>

        {/* Profile Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProfiles.map((p) => {
            const unlocked =
              p.isPhoneVisible && p.status === "APPROVED" && p.hasHoroscope;
            const displayPhone = getDisplayPhone(p);
            const fallbackPhoto =
              p.gender === "FEMALE"
                ? "/images/realistic/bride_priyadarshini.jpg"
                : "/images/realistic/groom_karthikeyan.jpg";

            return (
              <div
                key={p.id}
                className="bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl border border-[#E2E8F0] transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Photo & Status Badges */}
                  <div className="relative h-64 w-full bg-[#FAFAF5] overflow-hidden">
                    <img
                      src={p.photoUrl || fallbackPhoto}
                      alt={p.nameEn || p.nameTa}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 bg-[#14532D]/90 backdrop-blur-xs text-[#FACC15] text-[10px] font-bold px-2.5 py-1 rounded-full border border-white/20">
                      {p.gender === "FEMALE"
                        ? "மணமகள் • BRIDE"
                        : "மணமகன் • GROOM"}
                    </div>
                    {unlocked ? (
                      <div className="absolute top-3 right-3 bg-[#15803D] text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#FACC15]" />
                        <span>{isTa ? "அங்கீகரிக்கப்பட்டது" : "Approved"}</span>
                      </div>
                    ) : (
                      <div className="absolute top-3 right-3 bg-[#FACC15] text-[#14532D] text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                        <Clock className="w-3 h-3" />
                        <span>{isTa ? "சரிபார்ப்பில்" : "Pending"}</span>
                      </div>
                    )}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-4 text-white">
                      <span className="text-[10px] font-mono text-[#FACC15] font-bold block">
                        {p.profileId}
                      </span>
                      <h4 className="font-extrabold text-base leading-snug">
                        {isTa ? p.nameTa : p.nameEn}
                      </h4>
                      <p className="text-xs text-white/90">
                        {p.age} {isTa ? "வயது" : "yrs"}
                        {p.height ? ` • ${p.height}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="p-5 space-y-2.5 text-xs">
                    <div className="flex items-start gap-2 text-[#1E293B]">
                      <GraduationCap className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                      <span className="font-medium line-clamp-1">
                        {p.education}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 text-[#1E293B]">
                      <Briefcase className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                      <span className="font-semibold line-clamp-1">
                        {p.profession}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 text-[#1E293B]">
                      <MapPin className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                      <span className="font-medium line-clamp-1">
                        {p.city ? `${p.city}, ${p.district}` : p.district}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[#475569]">
                      <Calendar className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                      <span className="text-[11px] font-semibold">
                        {isTa ? "ஜாதகத் தேதி:" : "Horoscope Date:"}{" "}
                        <strong className="text-[#14532D]">
                          {formatTamilShortDate(p.horoscopeDate)}
                        </strong>
                      </span>
                    </div>

                    <div className="pt-2 border-t border-[#E2E8F0] grid grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-[#FAFAF5] p-2 rounded-xl">
                        <span className="text-[#475569] block text-[10px]">
                          குலம் (Kulam):
                        </span>
                        <span className="font-bold text-[#14532D] line-clamp-1">
                          {p.kulam}
                        </span>
                      </div>
                      <div className="bg-[#FAFAF5] p-2 rounded-xl">
                        <span className="text-[#475569] block text-[10px]">
                          ராசி / நட்சத்திரம்:
                        </span>
                        <span className="font-bold text-[#14532D] line-clamp-1">
                          {p.raasi || "-"} / {p.nakshatram || "-"}
                        </span>
                      </div>
                    </div>

                    {/* Phone Gating Pill */}
                    <div
                      className={`p-2.5 rounded-xl flex items-center justify-between gap-2 border text-[11px] font-bold ${
                        unlocked
                          ? "bg-[#DCFCE7]/60 border-[#15803D]/25 text-[#14532D]"
                          : "bg-[#FEF9C3] border-[#FACC15] text-[#14532D]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        {unlocked ? (
                          <PhoneCall className="w-3.5 h-3.5 text-[#15803D]" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-[#854D0E]" />
                        )}
                        <span>{displayPhone}</span>
                      </span>
                      <span className="text-[10px] font-extrabold">
                        {unlocked
                          ? isTa
                            ? "திறக்கப்பட்டது"
                            : "Unlocked"
                          : isTa
                            ? "அங்கீகாரத்திற்கு பின்"
                            : "After Approval"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Button */}
                <div className="p-5 pt-0">
                  <button
                    type="button"
                    onClick={() => void handleSelectProfile(p)}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-[#FACC15]" />
                    <span>
                      {isTa
                        ? "A4 ஜாதகம் காண்க & பதிவிறக்கம்"
                        : "View A4 Biodata & Download"}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Hidden Horoscope File Input for Updating Pending Profile */}
        <input
          ref={horoscopeInputRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => void handleReplaceHoroscopeFile(e.target.files?.[0])}
        />

        {/* Selected Profile A4 Biodata Modal */}
        {selectedProfile && (
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[94vh] flex flex-col shadow-2xl border border-[#E2E8F0] overflow-hidden my-auto">
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-[#14532D] text-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#15803D] border border-[#FACC15]/50 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-[#FACC15]" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-black text-sm sm:text-base truncate">
                      {selectedProfile.nameTa} ({selectedProfile.profileId})
                    </h4>
                    <p className="text-[11px] text-white/80 truncate">
                      {selectedProfile.profession} • {selectedProfile.district}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProfile(null)}
                  aria-label="Close biodata preview"
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Sheet + Contact Gate */}
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
                {loadingProfileDetail && (
                  <div className="p-3 rounded-xl bg-[#DCFCE7]/50 text-[#14532D] text-xs font-bold flex items-center gap-2">
                    <RotateCw className="w-4 h-4 animate-spin text-[#15803D]" />
                    <span>
                      {isTa
                        ? "ஜாதக ஆவணம் ஏற்றப்படுகிறது..."
                        : "Loading uploaded horoscope document..."}
                    </span>
                  </div>
                )}

                {horoscopeToast && (
                  <div className="p-3.5 rounded-xl bg-[#DCFCE7] border border-[#15803D]/30 text-xs font-bold text-[#14532D] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                    <span>{horoscopeToast}</span>
                  </div>
                )}

                {/* Phone Visibility Callout */}
                {selectedProfile.isPhoneVisible &&
                selectedProfile.status === "APPROVED" &&
                selectedProfile.hasHoroscope ? (
                  <div className="p-4 rounded-2xl bg-[#DCFCE7] border border-[#15803D]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs">
                      <span className="font-black text-[#14532D] block">
                        {isTa
                          ? "✓ நிர்வாகம் ஜாதகத்தை சரிபார்த்து அங்கீகரித்துள்ளது"
                          : "✓ Horoscope Verified & Approved by Admin"}
                      </span>
                      <span className="text-[#1E293B] mt-0.5 block">
                        {isTa ? "நேரடி கைபேசி எண்:" : "Direct Contact Phone:"}{" "}
                        <strong className="font-mono text-sm text-[#14532D]">
                          {selectedProfile.contactPhone}
                        </strong>
                      </span>
                    </div>
                    <a
                      href={`tel:${selectedProfile.contactPhone}`}
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold shadow-sm shrink-0"
                    >
                      <PhoneCall className="w-4 h-4 text-[#FACC15]" />
                      <span>
                        {isTa ? "நேரடியாக அழைக்க" : "Call Now"} (
                        {selectedProfile.contactPhone})
                      </span>
                    </a>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FEF9C3] border border-[#FACC15] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs text-[#1E293B]">
                      <Lock className="w-4 h-4 text-[#854D0E] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-black text-[#14532D]">
                          {isTa
                            ? `கைபேசி எண் மறைக்கப்பட்டுள்ளது (${getDisplayPhone(selectedProfile)})`
                            : `Phone Number Masked (${getDisplayPhone(selectedProfile)})`}
                        </p>
                        <p className="mt-0.5 leading-relaxed">
                          {isTa
                            ? "ஜாதகம் பதிவேற்றம் செய்யப்பட்டு நிர்வாகம் அப்ரூவ் கொடுத்த பிறகே முழு போன் எண் வெளியிடப்படும்."
                            : "Full phone number unlocks automatically after the horoscope is uploaded and approved by Admin."}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                      <input
                        type="tel"
                        maxLength={10}
                        value={ownerVerifyPhone}
                        onChange={(e) =>
                          setOwnerVerifyPhone(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder={
                          isTa ? "பதிவு செய்த 10 இலக்க எண்" : "Registered 10-digit phone"
                        }
                        className="px-3 py-2 rounded-xl border border-[#854D0E]/40 bg-white text-xs font-mono font-bold text-[#14532D] outline-hidden min-w-[180px]"
                      />
                      <button
                        type="button"
                        disabled={uploadingHoroscope}
                        onClick={() => horoscopeInputRef.current?.click()}
                        className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#14532D] hover:bg-[#15803D] text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
                      >
                        {uploadingHoroscope ? (
                          <RotateCw className="w-4 h-4 animate-spin text-[#FACC15]" />
                        ) : (
                          <Upload className="w-4 h-4 text-[#FACC15]" />
                        )}
                        <span>
                          {selectedProfile.hasHoroscope
                            ? isTa
                              ? "ஜாதகம் புதுப்பி"
                              : "Update Horoscope"
                            : isTa
                              ? "ஜாதகம் பதிவேற்றம்"
                              : "Upload Horoscope"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Full A4 Biodata Sheet */}
                <MatrimonyBiodataSheet
                  profile={selectedProfile}
                  lang={lang}
                  showActions={true}
                  showUploadedHoroscope={true}
                  onRequestHoroscopeUpload={
                    selectedProfile.status !== "APPROVED"
                      ? () => horoscopeInputRef.current?.click()
                      : undefined
                  }
                />
              </div>

              {/* Modal Footer */}
              <div className="px-5 sm:px-6 py-3.5 bg-[#FAFAF5] border-t border-[#E2E8F0] flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedProfile(null)}
                  className="min-h-[44px] px-5 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-bold text-[#1E293B] cursor-pointer"
                >
                  {isTa ? "மூடுக (Close)" : "Close"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Matrimony Profile Registration Modal */}
        {showRegisterModal && (
          <MatrimonyRegistrationModal
            lang={lang}
            onClose={() => setShowRegisterModal(false)}
            onProfileCreated={(created) => {
              setProfiles((prev) => [
                created,
                ...prev.filter((p) => p.profileId !== created.profileId),
              ]);
            }}
          />
        )}
      </div>
    </section>
  );
}
