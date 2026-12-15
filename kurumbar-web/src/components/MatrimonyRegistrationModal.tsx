"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileText,
  Lock,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
  UserRound,
  X,
} from "lucide-react";
import { KULAM_OPTIONS, TN_DISTRICTS_DATA } from "@/data/mockData";
import { findKuladeivamSuggestionsForKulam } from "@/data/kulamData";
import {
  DOSHAM_OPTIONS,
  MatrimonyBiodataProfile,
  MatrimonyGenderType,
  NAKSHATRAM_OPTIONS,
  RAASI_OPTIONS,
  createEmptyChart,
  fileToOptimizedDataUrl,
  formatTamilShortDate,
  maskPhoneClient,
} from "@/lib/matrimonyBiodata";
import SouthIndianChartEditor from "./SouthIndianChartEditor";
import MatrimonyBiodataSheet from "./MatrimonyBiodataSheet";

interface MatrimonyRegistrationModalProps {
  lang: "ta" | "en";
  onClose: () => void;
  onProfileCreated: (profile: MatrimonyBiodataProfile) => void;
}

interface FormState {
  nameTa: string;
  nameEn: string;
  gender: MatrimonyGenderType;
  age: string;
  dob: string;
  birthTime: string;
  height: string;
  kulam: string;
  kuladeivam: string;
  education: string;
  profession: string;
  income: string;
  siblings: string;
  fatherName: string;
  motherName: string;
  district: string;
  city: string;
  contactPhone: string;
  photoUrl: string;
  horoscopeDate: string;
  horoscopeUrl: string;
  horoscopeFileName: string;
  raasi: string;
  nakshatram: string;
  lagnam: string;
  dosham: string;
  rasiChart: string[];
  navamsamChart: string[];
  expectations: string;
}

function getTodayIso(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function MatrimonyRegistrationModal({
  lang,
  onClose,
  onProfileCreated,
}: MatrimonyRegistrationModalProps) {
  const isTa = lang === "ta";
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>("");
  const [serverSaved, setServerSaved] = useState<boolean>(false);
  const [createdProfile, setCreatedProfile] =
    useState<MatrimonyBiodataProfile | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState<FormState>({
    nameTa: "",
    nameEn: "",
    gender: "MALE",
    age: "",
    dob: "",
    birthTime: "",
    height: "",
    kulam: "",
    kuladeivam: "",
    education: "",
    profession: "",
    income: "",
    siblings: "",
    fatherName: "",
    motherName: "",
    district: "",
    city: "",
    contactPhone: "",
    photoUrl: "",
    horoscopeDate: getTodayIso(),
    horoscopeUrl: "",
    horoscopeFileName: "",
    raasi: "",
    nakshatram: "",
    lagnam: "",
    dosham: "இல்லை (No Dosham)",
    rasiChart: createEmptyChart(),
    navamsamChart: createEmptyChart(),
    expectations: "",
  });

  const updateField = <K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const { dataUrl } = await fileToOptimizedDataUrl(file, {
        maxWidth: 720,
        maxHeight: 960,
        quality: 0.85,
        allowPdf: false,
      });
      updateField("photoUrl", dataUrl);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        photoUrl:
          err instanceof Error
            ? err.message
            : "புகைப்படத்தை பதிவேற்ற முடியவில்லை.",
      }));
    }
  };

  const handleHoroscopeUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const { dataUrl, fileName } = await fileToOptimizedDataUrl(file, {
        maxWidth: 1400,
        maxHeight: 1900,
        quality: 0.85,
        allowPdf: true,
      });
      setForm((prev) => ({
        ...prev,
        horoscopeUrl: dataUrl,
        horoscopeFileName: fileName,
      }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next.horoscopeUrl;
        return next;
      });
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        horoscopeUrl:
          err instanceof Error
            ? err.message
            : "ஜாதகத்தை பதிவேற்ற முடியவில்லை.",
      }));
    }
  };

  const validateStep1 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (form.nameTa.trim().length < 2) {
      nextErrors.nameTa = isTa
        ? "வரனின் பெயரை (தமிழ்) உள்ளிடவும்"
        : "Please enter Tamil name";
    }
    if (form.nameEn.trim().length < 2) {
      nextErrors.nameEn = isTa
        ? "ஆங்கிலப் பெயரை உள்ளிடவும்"
        : "Please enter English name";
    }
    const ageNum = Number(form.age);
    if (!form.age || Number.isNaN(ageNum) || ageNum < 18 || ageNum > 75) {
      nextErrors.age = isTa
        ? "சரியான வயதை உள்ளிடவும் (18 - 75)"
        : "Enter a valid age (18 - 75)";
    }
    if (!form.kulam.trim()) {
      nextErrors.kulam = isTa ? "குலத்தை தேர்ந்தெடுக்கவும்" : "Select Kulam";
    }
    if (form.education.trim().length < 2) {
      nextErrors.education = isTa
        ? "கல்வித் தகுதியை உள்ளிடவும்"
        : "Enter education details";
    }
    if (form.profession.trim().length < 2) {
      nextErrors.profession = isTa
        ? "தொழில் / பதவி விவரத்தை உள்ளிடவும்"
        : "Enter profession / designation";
    }
    if (!form.district.trim()) {
      nextErrors.district = isTa
        ? "மாவட்டத்தை தேர்ந்தெடுக்கவும்"
        : "Select district";
    }
    const cleanDigits = form.contactPhone.replace(/\D/g, "");
    if (cleanDigits.length < 10) {
      nextErrors.contactPhone = isTa
        ? "சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்"
        : "Enter a valid 10-digit mobile number";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!form.horoscopeDate.trim()) {
      nextErrors.horoscopeDate = isTa
        ? "ஜாதகத் தேதியை தேர்ந்தெடுக்கவும்"
        : "Select horoscope date";
    }
    if (!form.horoscopeUrl.trim()) {
      nextErrors.horoscopeUrl = isTa
        ? "அங்கீகாரத்திற்கு ஜாதக கோப்பை (JPG/PNG/PDF) பதிவேற்றம் செய்வது அவசியம்"
        : "Uploading your horoscope file (JPG/PNG/PDF) is required for approval";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateStep2()) return;
    setSubmitError("");
    setIsSubmitting(true);

    const hasRasi = form.rasiChart.some((c) => c.trim().length > 0);
    const hasNavamsam = form.navamsamChart.some((c) => c.trim().length > 0);
    const formattedDob = form.dob ? formatTamilShortDate(form.dob) : undefined;
    const formattedHoroscopeDate = formatTamilShortDate(form.horoscopeDate);

    const payload = {
      nameTa: form.nameTa.trim(),
      nameEn: form.nameEn.trim(),
      gender: form.gender,
      age: Number(form.age),
      dob: formattedDob,
      birthTime: form.birthTime.trim() || undefined,
      height: form.height.trim() || undefined,
      education: form.education.trim(),
      profession: form.profession.trim(),
      income: form.income.trim() || undefined,
      kulam: form.kulam.trim(),
      kuladeivam: form.kuladeivam.trim() || undefined,
      raasi: form.raasi.trim() || undefined,
      nakshatram: form.nakshatram.trim() || undefined,
      lagnam: form.lagnam.trim() || undefined,
      dosham: form.dosham.trim() || undefined,
      siblings: form.siblings.trim() || undefined,
      district: form.district.trim(),
      city: form.city.trim() || undefined,
      fatherName: form.fatherName.trim() || undefined,
      motherName: form.motherName.trim() || undefined,
      contactPhone: form.contactPhone.trim(),
      photoUrl: form.photoUrl || undefined,
      horoscopeDate: formattedHoroscopeDate,
      horoscopeUrl: form.horoscopeUrl,
      horoscopeFileName: form.horoscopeFileName || undefined,
      rasiChart: hasRasi ? form.rasiChart : undefined,
      navamsamChart: hasNavamsam ? form.navamsamChart : undefined,
      expectations: form.expectations.trim() || undefined,
    };

    try {
      const apiUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005/api";
      const res = await fetch(`${apiUrl}/matrimony`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as {
          message?: string | string[];
        };
        const msg = Array.isArray(errData.message)
          ? errData.message.join(", ")
          : errData.message;
        throw new Error(msg || "பதிவு செய்ய முடியவில்லை.");
      }

      const saved = (await res.json()) as MatrimonyBiodataProfile;
      setCreatedProfile(saved);
      setServerSaved(true);
      onProfileCreated(saved);
      setStep(3);
    } catch (err) {
      // Graceful local preview fallback when backend server is unreachable
      const prefix = form.gender === "FEMALE" ? "F" : "M";
      const localId = `KMP-${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
      const masked = maskPhoneClient(form.contactPhone);
      const fallbackProfile: MatrimonyBiodataProfile = {
        id: localId,
        profileId: localId,
        nameTa: payload.nameTa,
        nameEn: payload.nameEn,
        gender: payload.gender,
        age: payload.age,
        dob: payload.dob || null,
        birthTime: payload.birthTime || null,
        height: payload.height || null,
        education: payload.education,
        profession: payload.profession,
        income: payload.income || null,
        kulam: payload.kulam,
        subKulam: null,
        kuladeivam: payload.kuladeivam || null,
        raasi: payload.raasi || null,
        nakshatram: payload.nakshatram || null,
        lagnam: payload.lagnam || null,
        dosham: payload.dosham || null,
        siblings: payload.siblings || null,
        district: payload.district,
        city: payload.city || null,
        fatherName: payload.fatherName || null,
        motherName: payload.motherName || null,
        contactPhone: masked,
        maskedPhone: masked,
        isPhoneVisible: false,
        hasHoroscope: true,
        photoUrl: payload.photoUrl || null,
        horoscopeDate: payload.horoscopeDate,
        horoscopeUrl: payload.horoscopeUrl,
        horoscopeFileName: payload.horoscopeFileName || null,
        rasiChart: hasRasi ? form.rasiChart : null,
        navamsamChart: hasNavamsam ? form.navamsamChart : null,
        expectations: payload.expectations || null,
        status: "PENDING",
        approvedAt: null,
      };
      setCreatedProfile(fallbackProfile);
      setServerSaved(false);
      setSubmitError(
        err instanceof Error
          ? `${err.message} — கீழே உள்ள A4 முன்னோட்டத்தை இப்போது பிரிண்ட்/பதிவிறக்கம் செய்யலாம்.`
          : "சர்வர் இணைப்பு இல்லை — உள்ளூர் A4 முன்னோட்டம் உருவாக்கப்பட்டது.",
      );
      onProfileCreated(fallbackProfile);
      setStep(3);
    } finally {
      setIsSubmitting(false);
    }
  };

  const kuladeivamSuggestions = form.kulam
    ? findKuladeivamSuggestionsForKulam(form.kulam)
    : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[94vh] flex flex-col shadow-2xl border border-[#E2E8F0] overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-[#14532D] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#15803D] border border-[#FACC15]/50 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#FACC15]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black truncate">
                {isTa
                  ? "புதிய வரன் & ஜாதகப் பதிவு (A4 Biodata Generator)"
                  : "Register Matrimony Profile & Horoscope"}
              </h3>
              <p className="text-[11px] text-white/80 truncate">
                {isTa
                  ? "ஜாதகம் பதிவேற்றி A4 வடிவில் பிரிண்ட் / டவுன்லோட் செய்க • அங்கீகாரத்திற்கு பின் போன் எண் வெளியிடப்படும்"
                  : "Upload horoscope & print A4 biodata • Phone number revealed only after Admin approval"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-5 sm:px-6 py-3 bg-[#FAFAF5] border-b border-[#E2E8F0] flex items-center justify-between gap-2 text-xs shrink-0 overflow-x-auto">
          {[
            { num: 1, label: isTa ? "1. வரன் & பதவி விவரங்கள்" : "1. Profile & Career" },
            { num: 2, label: isTa ? "2. ஜாதகம் & தேதி" : "2. Horoscope & Date" },
            { num: 3, label: isTa ? "3. A4 பிரிண்ட் & டவுன்லோட்" : "3. A4 Print & Download" },
          ].map((s) => (
            <div
              key={s.num}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full font-bold whitespace-nowrap ${
                step === s.num
                  ? "bg-[#15803D] text-white"
                  : step > s.num
                    ? "bg-[#DCFCE7] text-[#14532D]"
                    : "bg-white text-[#64748B] border border-[#E2E8F0]"
              }`}
            >
              {step > s.num ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
              ) : null}
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-5">
              {/* Privacy Callout */}
              <div className="p-3.5 rounded-2xl bg-[#FEF9C3] border border-[#FACC15] flex items-start gap-2.5 text-xs text-[#1E293B]">
                <Lock className="w-4 h-4 text-[#854D0E] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong className="text-[#14532D]">
                    {isTa ? "தனியுரிமை பாதுகாப்பு:" : "Phone Privacy Protection:"}
                  </strong>{" "}
                  {isTa
                    ? "உங்கள் கைபேசி எண் பாதுகாப்பாக சேமிக்கப்படும். ஜாதகம் சரிபார்க்கப்பட்டு நிர்வாகம் அங்கீகரிக்கும் வரை A4 சுயவிவரத்தில் 98653***** என மறைக்கப்பட்டு காட்டப்படும்."
                    : "Your phone number stays masked (e.g. 98653*****) on the website and A4 biodata sheet until Admin verifies your horoscope and approves your profile."}
                </p>
              </div>

              {/* Gender Selection */}
              <div>
                <label className="block text-xs font-bold text-[#1E293B] mb-1.5">
                  {isTa ? "வரன் வகை (Bride / Groom) *" : "Profile Type *"}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => updateField("gender", "MALE")}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      form.gender === "MALE"
                        ? "border-[#15803D] bg-[#DCFCE7] text-[#14532D]"
                        : "border-[#E2E8F0] text-[#475569] hover:bg-[#FAFAF5]"
                    }`}
                  >
                    <User className="w-4 h-4" />
                    <span>மணமகன் (Groom)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField("gender", "FEMALE")}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      form.gender === "FEMALE"
                        ? "border-[#15803D] bg-[#DCFCE7] text-[#14532D]"
                        : "border-[#E2E8F0] text-[#475569] hover:bg-[#FAFAF5]"
                    }`}
                  >
                    <UserRound className="w-4 h-4" />
                    <span>மணமகள் (Bride)</span>
                  </button>
                </div>
              </div>

              {/* Personal & Career Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    பெயர் (தமிழ் / Tamil Name) *
                  </label>
                  <input
                    type="text"
                    value={form.nameTa}
                    onChange={(e) => updateField("nameTa", e.target.value)}
                    placeholder="எ.கா. Dr. மனோஜ் V"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-hidden ${
                      errors.nameTa
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  />
                  {errors.nameTa && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.nameTa}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    பெயர் (ஆங்கிலம் / English Name) *
                  </label>
                  <input
                    type="text"
                    value={form.nameEn}
                    onChange={(e) => updateField("nameEn", e.target.value)}
                    placeholder="e.g. Dr. Manoj V"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-hidden ${
                      errors.nameEn
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  />
                  {errors.nameEn && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.nameEn}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    வயது (Age) *
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={75}
                    value={form.age}
                    onChange={(e) => updateField("age", e.target.value)}
                    placeholder="27"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-hidden ${
                      errors.age
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  />
                  {errors.age && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.age}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      பிறந்த தேதி (DOB)
                    </label>
                    <input
                      type="date"
                      value={form.dob}
                      onChange={(e) => updateField("dob", e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      பிறந்த நேரம் (Birth Time)
                    </label>
                    <input
                      type="text"
                      value={form.birthTime}
                      onChange={(e) => updateField("birthTime", e.target.value)}
                      placeholder="01:35 AM"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    குலம் (Kulam) *
                  </label>
                  <select
                    value={form.kulam}
                    onChange={(e) => updateField("kulam", e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium bg-white outline-hidden ${
                      errors.kulam
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  >
                    <option value="">குலம் தேர்ந்தெடுக்கவும்</option>
                    {KULAM_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                  {errors.kulam && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.kulam}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    குலதெய்வம் (Kuladeivam)
                  </label>
                  <input
                    type="text"
                    value={form.kuladeivam}
                    onChange={(e) => updateField("kuladeivam", e.target.value)}
                    placeholder="எ.கா. ஸ்ரீ வீரப்பத்திர சுவாமி"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium outline-hidden"
                  />
                  {kuladeivamSuggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {kuladeivamSuggestions.slice(0, 4).map((s) => {
                        const text = `${s.kuladeivamTa} — ${s.oorTa}`;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => updateField("kuladeivam", text)}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#DCFCE7] text-[#14532D] hover:bg-[#15803D] hover:text-white transition-colors cursor-pointer"
                          >
                            {s.kuladeivamTa} ({s.oorTa})
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    கல்வித் தகுதி (Education) *
                  </label>
                  <input
                    type="text"
                    value={form.education}
                    onChange={(e) => updateField("education", e.target.value)}
                    placeholder="e.g. MASTER IN PHYSIOTHERAPY (MPT)"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-hidden ${
                      errors.education
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  />
                  {errors.education && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.education}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    தொழில் / பதவி (Occupation / Position) *
                  </label>
                  <input
                    type="text"
                    value={form.profession}
                    onChange={(e) => updateField("profession", e.target.value)}
                    placeholder="e.g. Senior Engineer / Own Clinic, Coimbatore"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-hidden ${
                      errors.profession
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  />
                  {errors.profession && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />{" "}
                      {errors.profession}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      உயரம் (Height)
                    </label>
                    <input
                      type="text"
                      value={form.height}
                      onChange={(e) => updateField("height", e.target.value)}
                      placeholder="5.6 ft"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      மாத வருமானம் (Income)
                    </label>
                    <input
                      type="text"
                      value={form.income}
                      onChange={(e) => updateField("income", e.target.value)}
                      placeholder="1,00,000/-"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    உடன் பிறந்தவர்கள் (Siblings)
                  </label>
                  <input
                    type="text"
                    value={form.siblings}
                    onChange={(e) => updateField("siblings", e.target.value)}
                    placeholder="எ.கா. மூத்த சகோதரி"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    தந்தை பெயர் (Father&apos;s Name)
                  </label>
                  <input
                    type="text"
                    value={form.fatherName}
                    onChange={(e) => updateField("fatherName", e.target.value)}
                    placeholder="எ.கா. S. விவேகானந்தன்"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    தாயார் பெயர் (Mother&apos;s Name)
                  </label>
                  <input
                    type="text"
                    value={form.motherName}
                    onChange={(e) => updateField("motherName", e.target.value)}
                    placeholder="எ.கா. V. நிர்மலா"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    மாவட்டம் (District) *
                  </label>
                  <select
                    value={form.district}
                    onChange={(e) => updateField("district", e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium bg-white outline-hidden ${
                      errors.district
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  >
                    <option value="">மாவட்டம் தேர்ந்தெடுக்கவும்</option>
                    {Object.keys(TN_DISTRICTS_DATA).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  {errors.district && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.district}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    இடம் / ஊர் (City / Location)
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="எ.கா. கோயம்புத்தூர்"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    கைபேசி எண் (Phone — Masked until Approved) *
                  </label>
                  <input
                    type="tel"
                    maxLength={14}
                    value={form.contactPhone}
                    onChange={(e) =>
                      updateField("contactPhone", e.target.value)
                    }
                    placeholder="9865341289"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono font-bold outline-hidden ${
                      errors.contactPhone
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  />
                  {form.contactPhone.replace(/\D/g, "").length >= 6 && (
                    <p className="text-[11px] text-[#475569] mt-1">
                      அங்கீகாரத்திற்கு முன் காட்சி:{" "}
                      <strong className="font-mono text-[#991B1B]">
                        {maskPhoneClient(form.contactPhone)}
                      </strong>
                    </p>
                  )}
                  {errors.contactPhone && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />{" "}
                      {errors.contactPhone}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    வரன் புகைப்படம் (Candidate Photo)
                  </label>
                  <div className="flex items-center gap-3">
                    {form.photoUrl && (
                      <img
                        src={form.photoUrl}
                        alt="Candidate preview"
                        className="w-12 h-14 rounded-lg object-cover border border-[#15803D] shrink-0"
                      />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        void handlePhotoUpload(e.target.files?.[0])
                      }
                      className="w-full text-xs text-[#475569] file:mr-2 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#15803D] file:text-white hover:file:bg-[#14532D] cursor-pointer"
                    />
                  </div>
                  {errors.photoUrl && (
                    <p className="text-[11px] font-bold text-red-600 mt-1">
                      {errors.photoUrl}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: HOROSCOPE UPLOAD, DATE & CHARTS */}
          {step === 2 && (
            <div className="space-y-5">
              {/* Horoscope Upload Box */}
              <div
                className={`p-4 rounded-2xl border-2 border-dashed space-y-3 ${
                  errors.horoscopeUrl
                    ? "border-red-400 bg-red-50/40"
                    : form.horoscopeUrl
                      ? "border-[#15803D] bg-[#DCFCE7]/30"
                      : "border-[#15803D]/40 bg-[#FAFAF5]"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0">
                      <Upload className="w-5 h-5 text-[#FACC15]" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-[#14532D]">
                        {isTa
                          ? "ஜாதகம் பதிவேற்றம் (Upload Horoscope — JPG / PNG / PDF) *"
                          : "Upload Horoscope Document (JPG / PNG / PDF) *"}
                      </h4>
                      <p className="text-xs text-[#475569] mt-0.5">
                        {isTa
                          ? "அங்கீகாரம் கிடைத்து போன் எண் வெளியிட ஜாதகத்தை பதிவேற்றம் செய்வது கட்டாயம்."
                          : "Required before Admin can approve and unlock your phone number."}
                      </p>
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) =>
                      void handleHoroscopeUpload(e.target.files?.[0])
                    }
                    className="text-xs text-[#475569] file:mr-2 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#15803D] file:text-white hover:file:bg-[#14532D] cursor-pointer"
                  />
                </div>

                {form.horoscopeUrl && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-white border border-[#15803D]/30">
                    {form.horoscopeUrl.startsWith("data:application/pdf") ? (
                      <FileText className="w-8 h-8 text-[#15803D] shrink-0" />
                    ) : (
                      <img
                        src={form.horoscopeUrl}
                        alt="Horoscope preview"
                        className="w-14 h-16 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#14532D] truncate">
                        ✓ {form.horoscopeFileName || "horoscope_uploaded"}
                      </p>
                      <p className="text-[11px] text-[#475569]">
                        {isTa
                          ? "ஜாதகம் வெற்றிகரமாக இணைக்கப்பட்டது"
                          : "Horoscope attached successfully"}
                      </p>
                    </div>
                  </div>
                )}

                {errors.horoscopeUrl && (
                  <p className="text-xs font-bold text-red-600 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />{" "}
                    {errors.horoscopeUrl}
                  </p>
                )}
              </div>

              {/* Horoscope Date + Astrology Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                      ஜாதகத் தேதி (Horoscope Date) *
                    </span>
                  </label>
                  <input
                    type="date"
                    value={form.horoscopeDate}
                    onChange={(e) =>
                      updateField("horoscopeDate", e.target.value)
                    }
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-hidden ${
                      errors.horoscopeDate
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  />
                  {errors.horoscopeDate && (
                    <p className="text-[11px] font-bold text-red-600 mt-1">
                      {errors.horoscopeDate}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    ராசி (Rasi)
                  </label>
                  <select
                    value={form.raasi}
                    onChange={(e) => updateField("raasi", e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium bg-white outline-hidden"
                  >
                    <option value="">ராசி தேர்ந்தெடுக்கவும்</option>
                    {RAASI_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    நட்சத்திரம் (Nakshatram)
                  </label>
                  <select
                    value={form.nakshatram}
                    onChange={(e) => updateField("nakshatram", e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium bg-white outline-hidden"
                  >
                    <option value="">நட்சத்திரம் தேர்ந்தெடுக்கவும்</option>
                    {NAKSHATRAM_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    லக்னம் (Lagnam)
                  </label>
                  <select
                    value={form.lagnam}
                    onChange={(e) => updateField("lagnam", e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium bg-white outline-hidden"
                  >
                    <option value="">லக்னம் தேர்ந்தெடுக்கவும்</option>
                    {RAASI_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-[#1E293B] mb-1">
                    தோஷம் (Dosham)
                  </label>
                  <select
                    value={form.dosham}
                    onChange={(e) => updateField("dosham", e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] text-sm font-medium bg-white outline-hidden"
                  >
                    {DOSHAM_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Interactive Rasi & Navamsam 4x4 Chart Editors */}
              <div>
                <h4 className="text-xs font-extrabold text-[#14532D] mb-2">
                  {isTa
                    ? "ராசி & நவாம்சம் கட்டம் (A4 பிரிண்ட் ஷீட்டில் அச்சிடப்படும் — விருப்பம்)"
                    : "Rasi & Navamsam Grids (Printed directly on the A4 Biodata Sheet — Optional)"}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <SouthIndianChartEditor
                    title="ராசி"
                    value={form.rasiChart}
                    onChange={(next) => updateField("rasiChart", next)}
                  />
                  <SouthIndianChartEditor
                    title="நவாம்சம்"
                    value={form.navamsamChart}
                    onChange={(next) => updateField("navamsamChart", next)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: LIVE A4 BIODATA PREVIEW & DOWNLOAD */}
          {step === 3 && createdProfile && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#DCFCE7] border border-[#15803D]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-black text-[#14532D]">
                      {serverSaved
                        ? isTa
                          ? `வரன் & ஜாதகம் வெற்றிகரமாக பதிவு செய்யப்பட்டது! பதிவு எண்: ${createdProfile.profileId}`
                          : `Profile & Horoscope Registered! Profile ID: ${createdProfile.profileId}`
                        : isTa
                          ? `A4 ஜாதக முன்னோட்டம் தயார்! பதிவு எண்: ${createdProfile.profileId}`
                          : `A4 Biodata Preview Ready! Profile ID: ${createdProfile.profileId}`}
                    </p>
                    <p className="text-[#1E293B] mt-0.5">
                      {isTa
                        ? "நிர்வாகம் உங்கள் ஜாதகத்தை சரிபார்த்து அங்கீகரிக்கும் வரை கைபேசி எண் மறைக்கப்பட்டிருக்கும். அங்கீகாரத்திற்கு பின் முழு போன் எண்ணுடன் மீண்டும் பதிவிறக்கம் செய்யலாம்."
                        : "Your phone number stays masked until Admin verifies your uploaded horoscope and approves your profile."}
                    </p>
                  </div>
                </div>
                <span className="font-mono font-black text-sm bg-white text-[#14532D] px-3 py-1.5 rounded-xl border border-[#15803D]/30 shrink-0 self-start">
                  {createdProfile.profileId}
                </span>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-[#FEF9C3] border border-[#FACC15] text-xs font-bold text-[#854D0E]">
                  {submitError}
                </div>
              )}

              <MatrimonyBiodataSheet
                profile={createdProfile}
                lang={lang}
                showActions={true}
                showUploadedHoroscope={true}
              />
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="px-5 sm:px-6 py-4 bg-[#FAFAF5] border-t border-[#E2E8F0] flex items-center justify-between gap-3 shrink-0">
          {step === 1 && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#475569] hover:bg-white cursor-pointer"
              >
                {isTa ? "ரத்து செய்" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold shadow-md transition-colors cursor-pointer"
              >
                <span>
                  {isTa ? "அடுத்தது: ஜாதகம் பதிவேற்றம்" : "Next: Upload Horoscope"}
                </span>
                <ArrowRight className="w-4 h-4 text-[#FACC15]" />
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setStep(1)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs font-bold text-[#1E293B] hover:bg-[#F1F5F9] cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{isTa ? "பின்செல்" : "Back"}</span>
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleSubmit()}
                className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold shadow-md transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin text-[#FACC15]" />
                    <span>{isTa ? "பதிவு செய்கிறது..." : "Submitting..."}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-[#FACC15]" />
                    <span>
                      {isTa
                        ? "பதிவு செய்து A4 ஜாதகம் உருவாக்குக"
                        : "Submit & Generate A4 Biodata"}
                    </span>
                  </>
                )}
              </button>
            </>
          )}

          {step === 3 && (
            <div className="w-full flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#15803D] text-white text-xs font-bold cursor-pointer"
              >
                {isTa ? "முடிந்தது (Close)" : "Done"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
