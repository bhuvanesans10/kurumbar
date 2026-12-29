"use client";

import { useState } from "react";
import { getPublicApiBaseUrl } from "@/lib/apiConfig";
import { parseEncryptedResponse, secureApiFetch } from "@/lib/secureTransport";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Info,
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
  fileToOptimizedDataUrl,
  formatTamilShortDate,
  maskPhoneClient,
} from "@/lib/matrimonyBiodata";
import { calculateAgeFromIso } from "@/lib/dobUtils";
import DateOfBirthPicker from "./DateOfBirthPicker";
import MatrimonyBiodataSheet from "./MatrimonyBiodataSheet";

interface MatrimonyRegistrationModalProps {
  lang: "ta" | "en";
  onClose: () => void;
  onProfileCreated: (profile: MatrimonyBiodataProfile) => void;
}

interface FormState {
  name: string;
  gender: MatrimonyGenderType;
  dob: string;
  birthTime: string;
  birthPeriod: "AM" | "PM";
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
  expectations: string;
}

function formatBirthTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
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
    name: "",
    gender: "MALE",
    dob: "",
    birthTime: "",
    birthPeriod: "AM",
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
    expectations: "",
  });

  const minAgeForGender = form.gender === "MALE" ? 21 : 18;
  const computedAge = form.dob ? calculateAgeFromIso(form.dob) : null;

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

  const handleGenderChange = (nextGender: MatrimonyGenderType) => {
    const nextMinAge = nextGender === "MALE" ? 21 : 18;
    const ageNow = form.dob ? calculateAgeFromIso(form.dob) : null;
    setForm((prev) => ({ ...prev, gender: nextGender }));
    setErrors((prev) => {
      const next = { ...prev };
      if (ageNow !== null && ageNow < nextMinAge) {
        next.dob = isTa
          ? `ஆண்களுக்கு குறைந்தது ${nextMinAge} வயது நிரம்பியிருக்க வேண்டும்`
          : `Minimum age for ${nextGender === "MALE" ? "men" : "women"} is ${nextMinAge} years`;
      } else {
        delete next.dob;
      }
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
    if (form.name.trim().length < 2) {
      nextErrors.name = isTa
        ? "வரனின் பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துகள்)"
        : "Please enter candidate name (minimum 2 characters)";
    }

    if (!form.dob) {
      nextErrors.dob = isTa
        ? `பிறந்த தேதியைத் தேர்ந்தெடுக்கவும் (${form.gender === "MALE" ? "ஆண்கள் 21+" : "பெண்கள் 18+"})`
        : `Please select Date of Birth (${form.gender === "MALE" ? "Men 21+" : "Women 18+"})`;
    } else {
      const age = calculateAgeFromIso(form.dob);
      if (age === null || age < minAgeForGender) {
        nextErrors.dob = isTa
          ? form.gender === "MALE"
            ? "ஆண்களுக்கு குறைந்தது 21 வயது நிரம்பியிருக்க வேண்டும்"
            : "பெண்களுக்கு குறைந்தது 18 வயது நிரம்பியிருக்க வேண்டும்"
          : form.gender === "MALE"
            ? "Men must be at least 21 years old"
            : "Women must be at least 18 years old";
      } else if (age > 75) {
        nextErrors.dob = isTa
          ? "சரியான பிறந்த தேதியைத் தேர்ந்தெடுக்கவும் (அதிகபட்சம் 75 வயது)"
          : "Age must be 75 years or younger";
      }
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

    if (
      form.birthTime.trim() &&
      !/^(0[1-9]|1[0-2]):[0-5]\d$/.test(form.birthTime.trim())
    ) {
      nextErrors.birthTime = isTa
        ? "சரியான 4 இலக்க பிறந்த நேரத்தை உள்ளிடவும் (எ.கா: 01:35)"
        : "Enter a valid 4-digit birth time (HH:MM, 01:00–12:59)";
    }

    const cleanDigits = form.contactPhone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanDigits)) {
      nextErrors.contactPhone = isTa
        ? "சரியான 10 இலக்க இந்திய கைபேசி எண்ணை உள்ளிடவும் (6, 7, 8, 9 இல் துவங்க வேண்டும்)"
        : "Enter a valid 10-digit Indian mobile number starting with 6-9";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!form.horoscopeUrl.trim()) {
      nextErrors.horoscopeUrl = isTa
        ? "உங்கள் ஜாதகக் கோப்பை (JPG/PNG/PDF) பதிவேற்றம் செய்வது கட்டாயம்"
        : "Uploading your own horoscope file (JPG/PNG/PDF) is mandatory";
    }
    if (!form.horoscopeDate.trim()) {
      nextErrors.horoscopeDate = isTa
        ? "ஜாதகத் தேதியை தேர்ந்தெடுக்கவும்"
        : "Select horoscope date";
    }
    if (!form.raasi.trim()) {
      nextErrors.raasi = isTa
        ? "ராசியை தேர்ந்தெடுக்கவும் (கட்டாயம்)"
        : "Please select Raasi (mandatory)";
    }
    if (!form.nakshatram.trim()) {
      nextErrors.nakshatram = isTa
        ? "நட்சத்திரத்தை தேர்ந்தெடுக்கவும் (கட்டாயம்)"
        : "Please select Nakshatram (mandatory)";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateStep2()) return;
    setSubmitError("");
    setIsSubmitting(true);

    const trimmedName = form.name.trim();
    const ageNum = computedAge ?? minAgeForGender;
    const formattedDob = form.dob ? formatTamilShortDate(form.dob) : undefined;
    const formattedHoroscopeDate = formatTamilShortDate(form.horoscopeDate);
    const cleanPhone = form.contactPhone.replace(/\D/g, "");

    const payload = {
      nameTa: trimmedName,
      nameEn: trimmedName,
      gender: form.gender,
      age: ageNum,
      dob: formattedDob,
      birthTime: form.birthTime.trim()
        ? `${form.birthTime.trim()} ${form.birthPeriod}`
        : undefined,
      height: form.height.trim() || undefined,
      education: form.education.trim(),
      profession: form.profession.trim(),
      income: form.income.trim() || undefined,
      kulam: form.kulam.trim(),
      kuladeivam: form.kuladeivam.trim() || undefined,
      raasi: form.raasi.trim(),
      nakshatram: form.nakshatram.trim(),
      lagnam: form.lagnam.trim() || undefined,
      dosham: form.dosham.trim() || undefined,
      siblings: form.siblings.trim() || undefined,
      district: form.district.trim(),
      city: form.city.trim() || undefined,
      fatherName: form.fatherName.trim() || undefined,
      motherName: form.motherName.trim() || undefined,
      contactPhone: cleanPhone,
      photoUrl: form.photoUrl || undefined,
      horoscopeDate: formattedHoroscopeDate,
      horoscopeUrl: form.horoscopeUrl,
      horoscopeFileName: form.horoscopeFileName || undefined,
      expectations: form.expectations.trim() || undefined,
    };

    try {
      const apiUrl = getPublicApiBaseUrl();
      const res = await secureApiFetch(`${apiUrl}/matrimony`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await parseEncryptedResponse<{
          message?: string | string[];
        }>(res).catch(() => ({} as { message?: string | string[] }));
        const msg = Array.isArray(errData.message)
          ? errData.message.join(", ")
          : errData.message;
        throw new Error(msg || "பதிவு செய்ய முடியவில்லை.");
      }

      const saved = await parseEncryptedResponse<MatrimonyBiodataProfile>(res);
      setCreatedProfile(saved);
      setServerSaved(true);
      onProfileCreated(saved);
      setStep(3);
    } catch (err) {
      const prefix = form.gender === "FEMALE" ? "F" : "M";
      const localId = `KMP-${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;
      const masked = maskPhoneClient(cleanPhone);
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
        raasi: payload.raasi,
        nakshatram: payload.nakshatram,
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
        rasiChart: null,
        navamsamChart: null,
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
                  ? "புதிய வரன் & ஜாதகப் பதிவு (A4 Biodata)"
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
            { num: 2, label: isTa ? "2. ராசி, நட்சத்திரம் & ஜாதகம்" : "2. Rasi, Star & Horoscope" },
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
                    ? "உங்கள் கைபேசி எண் பாதுகாப்பாக சேமிக்கப்படும். ஜாதகம் சரிபார்க்கப்பட்டு நிர்வாகம் அங்கீகரிக்கும் வரை 98653***** என மறைக்கப்பட்டு காட்டப்படும்."
                    : "Your phone number stays masked (e.g. 98653*****) until Admin verifies your uploaded horoscope and approves your profile."}
                </p>
              </div>

              {/* Gender Selection (21+ Male / 18+ Female) */}
              <div>
                <label className="block text-xs font-bold text-[#1E293B] mb-1.5">
                  {isTa ? "வரன் வகை (Bride / Groom) *" : "Profile Type *"}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleGenderChange("MALE")}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      form.gender === "MALE"
                        ? "border-[#15803D] bg-[#DCFCE7] text-[#14532D]"
                        : "border-[#E2E8F0] text-[#475569] hover:bg-[#FAFAF5]"
                    }`}
                  >
                    <User className="w-4 h-4" />
                    <span>மணமகன் (Groom • 21+)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenderChange("FEMALE")}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      form.gender === "FEMALE"
                        ? "border-[#15803D] bg-[#DCFCE7] text-[#14532D]"
                        : "border-[#E2E8F0] text-[#475569] hover:bg-[#FAFAF5]"
                    }`}
                  >
                    <UserRound className="w-4 h-4" />
                    <span>மணமகள் (Bride • 18+)</span>
                  </button>
                </div>
              </div>

              {/* Single Name + Easy DOB Picker */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    {isTa
                      ? "வரனின் பெயர் (தமிழ் அல்லது ஆங்கிலம்) *"
                      : "Candidate Name (Tamil or English) *"}
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder={
                      isTa ? "எ.கா. Dr. மனோஜ் V / S. Anandhakumar" : "e.g. Dr. Manoj V"
                    }
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-hidden ${
                      errors.name
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  />
                  {errors.name && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    {isTa ? "பிறந்த நேரம் (Birth Time)" : "Birth Time"}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      value={form.birthTime}
                      onChange={(e) =>
                        updateField(
                          "birthTime",
                          formatBirthTimeInput(e.target.value),
                        )
                      }
                      placeholder="01:35"
                      className={`flex-1 px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-hidden ${
                        errors.birthTime
                          ? "border-red-500 bg-red-50/40"
                          : "border-[#CBD5E1] focus:border-[#15803D]"
                      }`}
                    />
                    <select
                      aria-label="Birth Time AM/PM"
                      value={form.birthPeriod}
                      onChange={(e) =>
                        updateField(
                          "birthPeriod",
                          e.target.value === "PM" ? "PM" : "AM",
                        )
                      }
                      className="px-3 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] bg-white text-sm font-bold outline-hidden"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                  {errors.birthTime && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.birthTime}
                    </p>
                  )}
                </div>

                {/* Clear Year/Month/Day DOB Picker enforcing 21+ Male / 18+ Female */}
                <div className="sm:col-span-2">
                  <DateOfBirthPicker
                    value={form.dob}
                    onChange={(iso) => updateField("dob", iso)}
                    lang={lang}
                    error={errors.dob}
                    minAge={minAgeForGender}
                    maxAge={75}
                    labelTa={`பிறந்த தேதி (Date of Birth — ${form.gender === "MALE" ? "ஆண்கள் 21+ வயது" : "பெண்கள் 18+ வயது"}) *`}
                    labelEn={`Date of Birth (${form.gender === "MALE" ? "Men 21+ yrs" : "Women 18+ yrs"}) *`}
                    helperTa={`ஆண்டு → மாதம் → நாள் எனத் தேர்ந்தெடுக்கவும் (${form.gender === "MALE" ? "ஆண்கள் 21 வயதுக்கு மேல்" : "பெண்கள் 18 வயதுக்கு மேல்"} மட்டுமே)`}
                    helperEn={`Select Year → Month → Day (${form.gender === "MALE" ? "Men 21+ years only" : "Women 18+ years only"})`}
                  />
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
                    கைபேசி எண் (10-Digit Phone — Masked until Approved) *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.contactPhone}
                    onChange={(e) =>
                      updateField(
                        "contactPhone",
                        e.target.value.replace(/\D/g, "").slice(0, 10),
                      )
                    }
                    placeholder="9865341289"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono font-bold outline-hidden ${
                      errors.contactPhone
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  />
                  {form.contactPhone.length >= 6 && (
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

          {/* STEP 2: MANDATORY RAASI / NAKSHATRAM & USER-UPLOADED JATHAGAM ONLY */}
          {step === 2 && (
            <div className="space-y-5">
              {/* How to Upload Jathagam Step-by-Step Guide */}
              <div className="p-4 rounded-2xl bg-[#F0FDF4] border border-[#86EFAC] space-y-2 text-xs">
                <div className="flex items-center gap-2 font-extrabold text-[#14532D]">
                  <Info className="w-4 h-4 text-[#15803D] shrink-0" />
                  <span>
                    {isTa
                      ? "ஜாதகம் பதிவேற்றுவது எப்படி? (How to Upload Jathagam)"
                      : "How to Upload Your Jathagam (Horoscope)"}
                  </span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[#334155] leading-relaxed">
                  <li>
                    {isTa
                      ? "உங்கள் அசல் ஜாதகத் தாள் / ஜாதகக் கட்டத்தை தெளிவான புகைப்படம் (JPG/PNG) அல்லது PDF கோப்பாக தயார் செய்யவும்."
                      : "Take a clear photo (JPG/PNG) or prepare a PDF copy of your original Jathagam document."}
                  </li>
                  <li>
                    {isTa
                      ? "கீழே உள்ள 'Choose File' பொத்தானை அழுத்தி உங்கள் ஜாதகக் கோப்பைத் தேர்ந்தெடுக்கவும் (கட்டங்கள் தனியாக நிரப்பத் தேவையில்லை)."
                      : "Tap 'Choose File' below to attach your Jathagam file directly (no need to fill Kattam grids manually)."}
                  </li>
                  <li>
                    {isTa
                      ? "கீழே ஜாதக முன்னோட்டம் தெரிந்ததும், ராசி மற்றும் நட்சத்திரத்தை கட்டாயமாகத் தேர்ந்தெடுத்து சமர்ப்பிக்கவும்."
                      : "Verify the preview below, select your mandatory Raasi & Nakshatram, and submit."}
                  </li>
                </ol>
              </div>

              {/* Mandatory User Horoscope Upload Box */}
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
                          ? "உங்கள் ஜாதகம் பதிவேற்றம் (Upload Jathagam — JPG / PNG / PDF) *"
                          : "Upload Your Jathagam Document (JPG / PNG / PDF) *"}
                      </h4>
                      <p className="text-xs text-[#475569] mt-0.5">
                        {isTa
                          ? "நீங்கள் பதிவேற்றும் ஜாதகம் மட்டுமே A4 சுயவிவரத்தில் இணைக்கப்படும்."
                          : "Only your uploaded Jathagam will be attached to the A4 profile."}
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
                          : "Jathagam attached successfully"}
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

              {/* Mandatory Raasi, Nakshatram + Clear Horoscope Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    ராசி (Rasi) *
                  </label>
                  <select
                    value={form.raasi}
                    onChange={(e) => updateField("raasi", e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium bg-white outline-hidden ${
                      errors.raasi
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  >
                    <option value="">ராசி தேர்ந்தெடுக்கவும் *</option>
                    {RAASI_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {errors.raasi && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.raasi}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    நட்சத்திரம் (Nakshatram) *
                  </label>
                  <select
                    value={form.nakshatram}
                    onChange={(e) => updateField("nakshatram", e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium bg-white outline-hidden ${
                      errors.nakshatram
                        ? "border-red-500 bg-red-50/30"
                        : "border-[#CBD5E1] focus:border-[#15803D]"
                    }`}
                  >
                    <option value="">நட்சத்திரம் தேர்ந்தெடுக்கவும் *</option>
                    {NAKSHATRAM_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  {errors.nakshatram && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />{" "}
                      {errors.nakshatram}
                    </p>
                  )}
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

                <div>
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

                <div className="sm:col-span-2">
                  <DateOfBirthPicker
                    value={form.horoscopeDate}
                    onChange={(iso) => updateField("horoscopeDate", iso)}
                    lang={lang}
                    error={errors.horoscopeDate}
                    minAge={0}
                    maxAge={30}
                    showAgeBadge={false}
                    labelTa="ஜாதகத் தேதி (Horoscope Date) *"
                    labelEn="Horoscope Date (Year / Month / Day) *"
                    helperTa="ஜாதகம் எழுதிய / பதிவு செய்யும் தேதியைத் தேர்ந்தெடுக்கவும்"
                    helperEn="Select the horoscope date (Year / Month / Day)"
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
