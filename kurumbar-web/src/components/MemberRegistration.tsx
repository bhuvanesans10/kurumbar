"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  TN_DISTRICTS_DATA,
  KULAM_OPTIONS,
  BLOOD_GROUPS,
} from "@/data/mockData";
import { findKuladeivamSuggestionsForKulam } from "@/data/kulamData";
import DateOfBirthPicker from "@/components/DateOfBirthPicker";
import { calculateAgeFromIso, formatDobDisplay } from "@/lib/dobUtils";
import { generateQrDataUrl, generateQrSvg } from "@/lib/qrGenerator";
import {
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Download,
  RotateCw,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Upload,
  Smartphone,
  User,
} from "lucide-react";

interface MemberRegistrationProps {
  lang: "ta" | "en";
}

interface MemberFormState {
  nameEn: string;
  nameTa: string;
  mobile: string;
  gender: "MALE" | "FEMALE";
  dob: string;
  bloodGroup: string;
  fatherName: string;
  maritalStatus: string;
  childrenMale: string;
  childrenFemale: string;
  district: string;
  constituency: string;
  address: string;
  pincode: string;
  kulam: string;
  kuladeivam: string;
  education: string;
  professionSector: string;
  jobTitle: string;
  houseType: string;
  landAvailable: string;
  landDetails: string;
  photoUrl: string;
}

const INITIAL_FORM_DATA: MemberFormState = {
  nameEn: "",
  nameTa: "",
  mobile: "",
  gender: "MALE",
  dob: "",
  bloodGroup: "",
  fatherName: "",
  maritalStatus: "Unmarried",
  childrenMale: "0",
  childrenFemale: "0",
  district: "",
  constituency: "",
  address: "",
  pincode: "",
  kulam: "",
  kuladeivam: "",
  education: "",
  professionSector: "PRIVATE",
  jobTitle: "",
  houseType: "OWN",
  landAvailable: "NO",
  landDetails: "",
  photoUrl: "",
};

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read photo file."));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!rawDataUrl) {
        reject(new Error("Empty photo file."));
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        const maxWidth = 320;
        const maxHeight = 400;
        const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
        const targetW = Math.max(1, Math.round(img.width * ratio));
        const targetH = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function MemberRegistration({ lang }: MemberRegistrationProps) {
  const isTa = lang === "ta";

  // Form State
  const [step, setStep] = useState<number>(1);
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [otpVerified, setOtpVerified] = useState<boolean>(false);
  const [sandboxOtp, setSandboxOtp] = useState<string | null>(null);
  const [otpDeliveryMode, setOtpDeliveryMode] = useState<"SMS" | "SANDBOX">("SANDBOX");
  const [otpChallengeToken, setOtpChallengeToken] = useState<string | null>(null);
  const [verificationToken, setVerificationToken] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState<string>("");
  const [otpTimer, setOtpTimer] = useState<number>(0);
  const [isSendingOtp, setIsSendingOtp] = useState<boolean>(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState<boolean>(false);
  const [declarationAgreed, setDeclarationAgreed] = useState<boolean>(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Form Data - Clean blank initial state without predefined/hardcoded demo values
  const [formData, setFormData] = useState<MemberFormState>(INITIAL_FORM_DATA);

  // Card flip state in preview
  const [showCardBack, setShowCardBack] = useState<boolean>(false);
  const [dobResetKey, setDobResetKey] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [issuedDateLabel] = useState<string>(() =>
    new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  );
  const [serverMember, setServerMember] = useState<{
    id: string;
    membershipId: string;
    status: string;
  } | null>(null);

  // OTP Countdown timer effect
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [otpTimer]);

  // Handle sending 6-digit OTP via server OTP API
  const handleSendOtp = async () => {
    if (isSendingOtp) return;
    const mobile = formData.mobile.trim();
    const mobileRegex = /^[6-9]\d{9}$/;
    if (!mobileRegex.test(mobile)) {
      setErrors((prev) => ({
        ...prev,
        mobile: isTa
          ? "சரியான 10 இலக்க இந்திய கைபேசி எண்ணை உள்ளிடவும் (6, 7, 8, 9 இல் துவங்க வேண்டும்)"
          : "Please enter a valid 10-digit Indian mobile number",
      }));
      return;
    }

    setIsSendingOtp(true);
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, purpose: "REGISTRATION" }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        message?: string | string[];
        devOtp?: string;
        deliveryMode?: "SMS" | "SANDBOX";
        resendAfterSeconds?: number;
        challengeToken?: string;
      };

      if (!res.ok) {
        const rawMsg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message;
        const msg =
          rawMsg ||
          (res.status === 409
            ? isTa
              ? "இந்த கைபேசி எண் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது."
              : "This mobile number is already registered."
            : isTa
              ? "OTP அனுப்ப முடியவில்லை. மீண்டும் முயற்சிக்கவும்."
              : "Unable to send OTP. Please try again.");
        setErrors((prev) => ({ ...prev, mobile: msg }));
        return;
      }

      setOtpChallengeToken(
        typeof data.challengeToken === "string" ? data.challengeToken : null,
      );
      setOtpDeliveryMode(data.deliveryMode === "SMS" ? "SMS" : "SANDBOX");
      setSandboxOtp(typeof data.devOtp === "string" ? data.devOtp : null);
      setOtpSent(true);
      setOtpVerified(false);
      setVerificationToken(null);
      setOtpTimer(
        typeof data.resendAfterSeconds === "number" &&
          data.resendAfterSeconds > 0
          ? data.resendAfterSeconds
          : 30,
      );
      setOtpInput("");
      setErrors((prev) => {
        const next = { ...prev };
        delete next.mobile;
        delete next.otp;
        return next;
      });
    } catch {
      setErrors((prev) => ({
        ...prev,
        mobile: isTa
          ? "இணைய இணைப்புப் பிழை. OTP அனுப்ப மீண்டும் முயற்சிக்கவும்."
          : "Network error while requesting OTP. Please try again.",
      }));
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Handle verifying the entered 6-digit OTP against server OTP API
  const handleVerifyOtp = async () => {
    if (isVerifyingOtp) return;
    const code = otpInput.trim();
    if (!/^\d{6}$/.test(code)) {
      setErrors((prev) => ({
        ...prev,
        otp: isTa
          ? "6 இலக்க OTP குறியீட்டை உள்ளிடவும்"
          : "Please enter the 6-digit OTP code",
      }));
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: formData.mobile.trim(),
          otp: code,
          ...(otpChallengeToken ? { challengeToken: otpChallengeToken } : {}),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        verified?: boolean;
        verificationToken?: string;
        message?: string | string[];
      };

      if (!res.ok || !data.verified) {
        const rawMsg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message;
        setErrors((prev) => ({
          ...prev,
          otp:
            rawMsg ||
            (isTa
              ? "தவறான OTP குறியீடு! மீண்டும் சரிபார்த்து உள்ளிடவும்"
              : "Invalid OTP code. Please enter the correct code"),
        }));
        return;
      }

      setOtpVerified(true);
      setVerificationToken(data.verificationToken ?? null);
      setSandboxOtp(null);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.otp;
        return next;
      });
    } catch {
      setErrors((prev) => ({
        ...prev,
        otp: isTa
          ? "OTP சரிபார்ப்பு சேவையை அணுக முடியவில்லை. மீண்டும் முயற்சிக்கவும்."
          : "Unable to reach OTP verification service. Please try again.",
      }));
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // Clear specific field error on change and reset OTP verification if mobile changes
  const updateField = (field: keyof MemberFormState, value: string) => {
    if (field === "mobile") {
      const cleaned = value.replace(/\D/g, "");
      setFormData((prev) => ({ ...prev, mobile: cleaned }));
      if (otpSent || otpVerified) {
        setOtpSent(false);
        setOtpVerified(false);
        setSandboxOtp(null);
        setOtpChallengeToken(null);
        setVerificationToken(null);
        setOtpInput("");
        setOtpTimer(0);
      }
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }));
    }

    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Step-level form validation
  const validateStep = (currentStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (currentStep === 1) {
      if (!formData.nameEn.trim() || formData.nameEn.trim().length < 2) {
        nextErrors.nameEn = isTa
          ? "ஆங்கிலத்தில் சரியான பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துக்கள்)"
          : "Please enter a valid English name (min 2 characters)";
      }
      if (!formData.nameTa.trim() || formData.nameTa.trim().length < 2) {
        nextErrors.nameTa = isTa
          ? "தமிழில் சரியான பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துக்கள்)"
          : "Please enter a valid Tamil name (min 2 characters)";
      }
      const mobileRegex = /^[6-9]\d{9}$/;
      if (!mobileRegex.test(formData.mobile.trim())) {
        nextErrors.mobile = isTa
          ? "சரியான 10 இலக்க இந்திய கைபேசி எண்ணை உள்ளிடவும் (6, 7, 8, 9 இல் துவங்க வேண்டும்)"
          : "Please enter a valid 10-digit Indian mobile number";
      } else if (!otpVerified) {
        nextErrors.otp = isTa
          ? "தயவுசெய்து கைபேசி எண்ணை OTP மூலம் சரிபார்க்கவும்"
          : "Please verify mobile number with OTP";
      }
      if (!formData.dob) {
        nextErrors.dob = isTa
          ? "பிறந்த நாள், மாதம் மற்றும் ஆண்டை முழுமையாகத் தேர்ந்தெடுக்கவும்"
          : "Please select complete Date of Birth (Day, Month, and Year)";
      } else {
        const exactAge = calculateAgeFromIso(formData.dob);
        if (exactAge === null || exactAge < 18) {
          nextErrors.dob = isTa
            ? "உறுப்பினர் வயது குறைந்தது 18 அல்லது அதற்கு மேல் இருக்க வேண்டும்"
            : "Member age must be 18 years or older";
        }
      }
      if (!formData.bloodGroup) {
        nextErrors.bloodGroup = isTa
          ? "இரத்த வகையை தேர்ந்தெடுக்கவும்"
          : "Please select Blood Group";
      }
    } else if (currentStep === 2) {
      if (!formData.fatherName.trim() || formData.fatherName.trim().length < 2) {
        nextErrors.fatherName = isTa
          ? "தந்தை / கணவர் பெயரை உள்ளிடவும்"
          : "Please enter Father's / Husband's name";
      }
      if (!formData.district) {
        nextErrors.district = isTa
          ? "சொந்த மாவட்டத்தை தேர்ந்தெடுக்கவும்"
          : "Please select native district";
      }
      if (!formData.address.trim() || formData.address.trim().length < 8) {
        nextErrors.address = isTa
          ? "முழு வீட்டு முகவரியை உள்ளிடவும் (குறைந்தது 8 எழுத்துக்கள்)"
          : "Please enter full residential address (min 8 characters)";
      }
      const pincodeRegex = /^\d{6}$/;
      if (!pincodeRegex.test(formData.pincode.trim())) {
        nextErrors.pincode = isTa
          ? "சரியான 6 இலக்க அஞ்சல் குறியீட்டு எண்ணை (PIN code) உள்ளிடவும்"
          : "Please enter a valid 6-digit postal PIN code";
      }
    } else if (currentStep === 3) {
      if (!formData.kulam) {
        nextErrors.kulam = isTa
          ? "குலத்தை தேர்ந்தெடுக்கவும்"
          : "Please select Kulam";
      }
      if (!formData.kuladeivam.trim() || formData.kuladeivam.trim().length < 2) {
        nextErrors.kuladeivam = isTa
          ? "குலதெய்வம் திருக்கோவில் பெயரை உள்ளிடவும்"
          : "Please enter Kuladeivam temple name";
      }
      if (!formData.education.trim()) {
        nextErrors.education = isTa
          ? "கல்வித் தகுதியை உள்ளிடவும்"
          : "Please enter highest education";
      }
      if (!formData.jobTitle.trim()) {
        nextErrors.jobTitle = isTa
          ? "பதவி அல்லது தொழிலை உள்ளிடவும்"
          : "Please enter job title or designation";
      }
    } else if (currentStep === 4) {
      if (!declarationAgreed) {
        nextErrors.declaration = isTa
          ? "தொடர சமுதாய உறுதிமொழியை ஏற்க வேண்டும்"
          : "You must agree to the community bylaws to proceed";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // Calculate Member ID format: TN + District Code + M/W + 7 Digits (e.g. TN01M0000001)
  const getMemberId = () => {
    if (serverMember?.membershipId) {
      return serverMember.membershipId;
    }
    const districtIdx = Object.keys(TN_DISTRICTS_DATA).indexOf(formData.district);
    const districtCode = String(districtIdx >= 0 ? districtIdx + 1 : 1).padStart(2, "0");
    const genderCode = formData.gender === "MALE" ? "M" : "W";
    return `TN${districtCode}${genderCode}0000001`;
  };

  // Handle District Change to sync Constituencies and clear district error
  const handleDistrictChange = (dist: string) => {
    const constituencies = TN_DISTRICTS_DATA[dist] || [];
    setFormData((prev) => ({
      ...prev,
      district: dist,
      constituency: constituencies[0] || "",
    }));
    if (errors.district) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.district;
        return next;
      });
    }
  };

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({
        ...prev,
        photo: isTa
          ? "சரியான படக் கோப்பை (JPG, PNG, WEBP) தேர்ந்தெடுக்கவும்"
          : "Please select a valid image file (JPG, PNG, WEBP)",
      }));
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setErrors((prev) => ({
        ...prev,
        photo: isTa
          ? "புகைப்படத்தின் அளவு 5MB-க்கும் குறைவாக இருக்க வேண்டும்"
          : "Photo size must be 5MB or less",
      }));
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setFormData((prev) => ({ ...prev, photoUrl: dataUrl }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next.photo;
        return next;
      });
    } catch {
      setErrors((prev) => ({
        ...prev,
        photo: isTa
          ? "புகைப்படத்தை படிக்க முடியவில்லை. வேறு படத்தை முயற்சிக்கவும்."
          : "Could not read photo file. Please try another image.",
      }));
    }
  };

  const handleResetForm = () => {
    setFormData(INITIAL_FORM_DATA);
    setStep(1);
    setOtpSent(false);
    setOtpVerified(false);
    setSandboxOtp(null);
    setOtpChallengeToken(null);
    setVerificationToken(null);
    setOtpInput("");
    setOtpTimer(0);
    setDeclarationAgreed(false);
    setErrors({});
    setSubmitError(null);
    setServerMember(null);
    setShowCardBack(false);
    setDobResetKey((prev) => prev + 1);
  };

  const handleNext = async () => {
    if (isSubmitting) return;
    if (!validateStep(step)) {
      return;
    }
    if (step < 4) {
      setSubmitError(null);
      setStep(step + 1);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    let shouldAdvanceToCard = false;

    try {
      const apiUrl = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:3005/api"
      ).replace(/\/+$/, "");
      const res = await fetch(`${apiUrl}/members`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(verificationToken
            ? { "X-Otp-Verification-Token": verificationToken }
            : {}),
        },
        body: JSON.stringify({
          nameTa: formData.nameTa.trim(),
          nameEn: formData.nameEn.trim(),
          mobile: formData.mobile.trim(),
          gender: formData.gender,
          dob: formData.dob.trim() || undefined,
          bloodGroup: formData.bloodGroup.trim() || undefined,
          fatherName: formData.fatherName.trim() || undefined,
          maritalStatus: formData.maritalStatus.trim() || undefined,
          childrenMale: parseInt(formData.childrenMale, 10) || 0,
          childrenFemale: parseInt(formData.childrenFemale, 10) || 0,
          district: formData.district.trim(),
          constituency: formData.constituency.trim() || undefined,
          address: formData.address.trim(),
          pincode: formData.pincode.trim(),
          kulam: formData.kulam.trim(),
          kuladeivam: formData.kuladeivam.trim() || undefined,
          education: formData.education.trim() || undefined,
          professionSector: formData.professionSector.trim() || undefined,
          jobTitle: formData.jobTitle.trim() || undefined,
          houseType: formData.houseType.trim() || undefined,
          landAvailable: formData.landAvailable.trim() || undefined,
          landDetails: formData.landDetails.trim() || undefined,
          photoUrl: formData.photoUrl.trim() || undefined,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          id: string;
          membershipId: string;
          status: string;
        };
        setServerMember(data);
        shouldAdvanceToCard = true;
      } else {
        const errData = (await res.json().catch(() => ({}))) as {
          message?: string | string[];
        };
        const rawMsg = Array.isArray(errData.message)
          ? errData.message.join(", ")
          : errData.message;
        setSubmitError(
          rawMsg ||
            (res.status === 409
              ? isTa
                ? "இந்த கைபேசி எண் ஏற்கனவே உறுப்பினராகப் பதிவு செய்யப்பட்டுள்ளது."
                : "A member with this mobile number is already registered."
              : isTa
                ? "உறுப்பினர் பதிவில் பிழை ஏற்பட்டது. விவரங்களைச் சரிபார்க்கவும்."
                : "Registration failed. Please verify your details and try again."),
        );
      }
    } catch (err) {
      // Backend server unreachable (e.g., standalone static preview): allow local preview with notice
      console.warn("API server unreachable; showing local ID preview:", err);
      setServerMember(null);
      shouldAdvanceToCard = true;
    } finally {
      setIsSubmitting(false);
      if (shouldAdvanceToCard) {
        setStep(5);
      }
    }
  };

  const handlePrev = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const getVerifyUrl = () => {
    const id = getMemberId();
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://kurumbar.org";
    return `${origin}/verify/${encodeURIComponent(id)}`;
  };

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const triggerPrint = () => {
    if (typeof window === "undefined") return;
    const memberId = getMemberId();
    const qrSvg = generateQrSvg(getVerifyUrl(), {
      fgColor: "#14532D",
      bgColor: "#FFFFFF",
      quietZone: 2,
    });
    const statusLabel = (serverMember?.status || "PREVIEW").toUpperCase();
    const origin = window.location.origin;
    const photoSrc = formData.photoUrl.startsWith("data:")
      ? formData.photoUrl
      : `${origin}${formData.photoUrl || "/images/member_avatar.png"}`;
    const logoSrc = `${origin}/brand/logo.png`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }

    doc.open();
    doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Kurumbar Digital ID - ${escapeHtml(memberId)}</title>
  <style>
    @page { size: A4 portrait; margin: 16mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: system-ui, -apple-system, 'Noto Sans Tamil', sans-serif; background: #fff; color: #0f172a; display: flex; flex-direction: column; align-items: center; gap: 20px; }
    .card { width: 420px; border-radius: 20px; border: 4px solid #FACC15; background: linear-gradient(135deg, #14532D, #15803D, #14532D); color: #fff; padding: 20px; overflow: hidden; }
    .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 10px; margin-bottom: 14px; }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand img { width: 34px; height: 34px; background: #fff; border-radius: 8px; padding: 3px; object-fit: contain; }
    .badge { background: #FACC15; color: #14532D; font-size: 10px; font-weight: 900; padding: 3px 8px; border-radius: 999px; }
    .grid { display: flex; gap: 14px; align-items: center; }
    .photo { width: 88px; height: 104px; border-radius: 12px; border: 2px solid #FACC15; object-fit: cover; background: #fff; }
    .meta { font-size: 11px; line-height: 1.45; flex: 1; }
    .meta .label { font-size: 9px; color: rgba(255,255,255,0.68); display: block; }
    .footer { margin: 14px -20px -20px; padding: 12px 20px; background: rgba(0,0,0,0.25); border-top: 1px solid rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: space-between; }
    .qr { width: 58px; height: 58px; background: #fff; padding: 3px; border-radius: 8px; }
    .qr svg { width: 100%; height: 100%; display: block; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="brand">
        <img src="${escapeHtml(logoSrc)}" alt="Logo" />
        <div>
          <div style="font-weight:800;font-size:12px;">KURUMBAR COMMUNITY PLATFORM</div>
          <div style="font-size:10px;color:#FACC15;font-weight:700;">குறும்பர் சமுதாய டிஜிட்டல் அடையாள அட்டை</div>
        </div>
      </div>
      <span class="badge">${escapeHtml(statusLabel)}</span>
    </div>
    <div class="grid">
      <img class="photo" src="${escapeHtml(photoSrc)}" alt="Photo" />
      <div class="meta">
        <span class="label">பெயர் (Name)</span>
        <strong style="font-size:13px;">${escapeHtml(formData.nameTa)}</strong><br/>
        <span>${escapeHtml(formData.nameEn)}</span>
        <span class="label" style="margin-top:4px;">தந்தை / கணவர் (Father/Spouse)</span>
        <strong>${escapeHtml(formData.fatherName)}</strong>
        <span class="label" style="margin-top:4px;">DOB / Blood</span>
        <strong>${escapeHtml(formatDobDisplay(formData.dob))} • ${escapeHtml(formData.bloodGroup)}</strong>
        <span class="label" style="margin-top:4px;">மாவட்டம் (District)</span>
        <strong>${escapeHtml(formData.district)}</strong>
      </div>
    </div>
    <div class="footer">
      <div>
        <div style="font-size:9px;color:#FACC15;font-weight:900;">MEMBER ID NO</div>
        <div style="font-family:monospace;font-size:16px;font-weight:900;letter-spacing:1.5px;">${escapeHtml(memberId)}</div>
      </div>
      <div class="qr">${qrSvg}</div>
    </div>
  </div>
  <div class="card">
    <div class="header">
      <span style="font-size:11px;font-weight:900;color:#FACC15;">RESIDENTIAL &amp; COMMUNITY DATA</span>
      <span style="font-size:10px;color:rgba(255,255,255,0.75);">BACK SIDE</span>
    </div>
    <div class="meta">
      <span class="label">இருப்பிட முகவரி (Address)</span>
      <strong>${escapeHtml(formData.address)} - ${escapeHtml(formData.pincode)}</strong>
      <span class="label" style="margin-top:8px;">குலம் / குலதெய்வம்</span>
      <strong>${escapeHtml(formData.kulam)} • ${escapeHtml(formData.kuladeivam)}</strong>
      <span class="label" style="margin-top:8px;">பணி / தொகுதி</span>
      <strong>${escapeHtml(formData.jobTitle)} • ${escapeHtml(formData.constituency)}</strong>
    </div>
    <div class="footer" style="font-size:10px;">
      <div>வழங்கிய தேதி: ${escapeHtml(issuedDateLabel)}<br/><strong style="color:#FACC15;">வாழ்நாள் உறுப்பினர் (Lifetime)</strong></div>
      <div style="text-align:right;"><strong>மாநில செயலாளர்</strong><br/><span style="color:#FACC15;">தமிழ்நாடு குறும்பர் சங்கம்</span></div>
    </div>
  </div>
</body>
</html>`);
    doc.close();

    window.setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }, 350);
  };

  return (
    <section id="register" className="py-16 lg:py-24 bg-[#FAFAF5] border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 bg-[#DCFCE7] text-[#14532D] text-xs font-bold px-3.5 py-1.5 rounded-full mb-3 border border-[#15803D]/20">
            <UserCheck className="w-4 h-4 text-[#15803D]" />
            <span>{isTa ? "சமுதாய உறுப்பினர் சேர்க்கை & டிஜிட்டல் அட்டை" : "Official Member Registration & Digital ID"}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-[#14532D] tracking-tight">
            {isTa ? "குறும்பர் சமுதாய உறுப்பினர் பதிவு படிவம்" : "Kurumbar Community Registration Portal"}
          </h2>
          <p className="text-base text-[#475569] mt-3">
            {isTa
              ? "உங்கள் சுயவிவரங்களை பூர்த்தி செய்து உடனடியாக அதிகாரப்பூர்வ QR டிஜிட்டல் அடையாள அட்டையை பெற்றுக் கொள்ளுங்கள். (முற்றிலும் இலவசம்)"
              : "Register your family and receive an authenticated, verifiable Digital QR Member ID card instantly. (Free community initiative)"}
          </p>
        </div>

        {/* Stepper Progress */}
        <div className="max-w-4xl mx-auto mb-10">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-1/2 left-0 right-0 h-1 bg-[#E2E8F0] -translate-y-1/2 z-0" />
            <div
              className="absolute top-1/2 left-0 h-1 bg-[#15803D] -translate-y-1/2 z-0 transition-all duration-300"
              style={{ width: `${((Math.min(step, 4) - 1) / 3) * 100}%` }}
            />

            {[
              { num: 1, labelTa: "தனிநபர் விவரம்", labelEn: "Personal" },
              { num: 2, labelTa: "குடும்பம் & முகவரி", labelEn: "Address" },
              { num: 3, labelTa: "சமூகம் & தொழில்", labelEn: "Career" },
              { num: 4, labelTa: "புகைப்படம்", labelEn: "Photo" },
              { num: 5, labelTa: "டிஜிட்டல் அட்டை", labelEn: "ID Card" },
            ].map((s) => (
              <div key={s.num} className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all shadow-xs ${
                    step >= s.num
                      ? "bg-[#15803D] text-white ring-4 ring-[#DCFCE7]"
                      : "bg-white text-[#475569] border-2 border-[#E2E8F0]"
                  }`}
                >
                  {step > s.num ? <CheckCircle2 className="w-5 h-5" /> : s.num}
                </div>
                <span className="text-[11px] font-bold mt-2 text-[#1E293B] hidden sm:block">
                  {isTa ? s.labelTa : s.labelEn}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Form & ID Card Container */}
        <div className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-10 shadow-xl border border-[#E2E8F0]">
          {/* STEP 1: Personal Details */}
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="border-b border-[#E2E8F0] pb-4">
                <h3 className="text-xl font-bold text-[#14532D]">
                  {isTa ? "படி 1: தனிப்பட்ட விவரங்கள் மற்றும் கைபேசி சரிபார்ப்பு" : "Step 1: Personal Details & Mobile Verification"}
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  {isTa ? "உங்கள் சரியான விவரங்களை உள்ளிடவும். அடையாள அட்டையில் இது அச்சிடப்படும்." : "Provide accurate details for the digital identity card."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    பெயர் (ஆங்கிலத்தில் - Name in English) *
                  </label>
                  <input
                    type="text"
                    value={formData.nameEn}
                    onChange={(e) => updateField("nameEn", e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm ${
                      errors.nameEn ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                    placeholder="e.g. K. Senthilkumar"
                  />
                  {errors.nameEn && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.nameEn}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    பெயர் (தமிழில் - Name in Tamil) *
                  </label>
                  <input
                    type="text"
                    value={formData.nameTa}
                    onChange={(e) => updateField("nameTa", e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm ${
                      errors.nameTa ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                    placeholder="எ.கா. கே. செந்தில்குமார்"
                  />
                  {errors.nameTa && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.nameTa}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    {isTa ? "கைபேசி எண் (Mobile Number) *" : "Mobile Number *"}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3.5 top-2.5 text-xs font-bold text-[#475569]">+91</span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={formData.mobile}
                        onChange={(e) =>
                          updateField("mobile", e.target.value.replace(/\D/g, "").slice(0, 10))
                        }
                        className={`w-full pl-12 pr-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm ${
                          errors.mobile ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                        }`}
                        placeholder="9876543210"
                      />
                    </div>
                    {otpVerified ? (
                      <span className="inline-flex items-center gap-1.5 bg-[#DCFCE7] text-[#14532D] text-xs font-bold px-3.5 py-2 rounded-xl border border-[#15803D]/20 shadow-xs">
                        <CheckCircle2 className="w-4 h-4 text-[#15803D]" /> {isTa ? "சரிபார்க்கப்பட்டது" : "Verified"}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={isSendingOtp || formData.mobile.length < 10}
                        className={`text-xs font-bold px-4 py-2.5 rounded-xl whitespace-nowrap shadow-xs transition-all flex items-center gap-1.5 ${
                          formData.mobile.length === 10
                            ? "bg-[#15803D] hover:bg-[#14532D] text-white cursor-pointer"
                            : "bg-[#E2E8F0] text-[#94A3B8] cursor-not-allowed"
                        }`}
                      >
                        {isSendingOtp ? (
                          <>
                            <RotateCw className="w-3.5 h-3.5 animate-spin" />
                            <span>{isTa ? "அனுப்புகிறது..." : "Sending..."}</span>
                          </>
                        ) : otpSent ? (
                          isTa ? "மீண்டும் அனுப்புக" : "Resend"
                        ) : (
                          isTa ? "OTP அனுப்புக" : "Send OTP"
                        )}
                      </button>
                    )}
                  </div>
                  {errors.mobile && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.mobile}
                    </p>
                  )}

                  {/* OTP Verification Box */}
                  {otpSent && !otpVerified && (
                    <div className="mt-3 p-3.5 bg-[#F0FDF4] border border-[#86EFAC] rounded-xl space-y-2.5 animate-in fade-in duration-200">
                      {/* Sandbox Preview Banner (shown only when API is in sandbox mode and returns devOtp) */}
                      {sandboxOtp && otpDeliveryMode === "SANDBOX" ? (
                        <div className="bg-[#FEF9C3] border border-[#FACC15] p-2.5 rounded-lg flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <Smartphone className="w-4 h-4 text-[#854D0E] shrink-0" />
                            <div>
                              <span className="font-bold text-[#854D0E] block">
                                {isTa ? "OTP சர்வர் சோதனை குறியீடு (Sandbox OTP):" : "API Sandbox OTP Code:"}
                              </span>
                              <span className="font-mono font-black text-sm text-[#14532D] tracking-widest">
                                {sandboxOtp}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setOtpInput(sandboxOtp);
                              setErrors((prev) => {
                                const next = { ...prev };
                                delete next.otp;
                                return next;
                              });
                            }}
                            className="bg-[#15803D] hover:bg-[#14532D] text-white text-[11px] font-bold px-2.5 py-1 rounded-md transition-all shadow-xs cursor-pointer"
                          >
                            {isTa ? "தானாக நிரப்புக" : "Auto-fill"}
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] font-semibold text-[#14532D]">
                          {isTa
                            ? `+91 ${formData.mobile} என்ற எண்ணிற்கு 6 இலக்க SMS OTP அனுப்பப்பட்டுள்ளது.`
                            : `A 6-digit verification OTP has been sent via SMS to +91 ${formData.mobile}.`}
                        </p>
                      )}

                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-[#14532D] uppercase">
                          {isTa ? "6-இலக்க OTP குறியீட்டை உள்ளிடவும்" : "Enter 6-Digit OTP Code"}
                        </label>
                        {otpTimer > 0 ? (
                          <span className="text-[11px] font-mono text-[#64748B]">
                            {isTa ? `மீண்டும் அனுப்ப: ${otpTimer} விநாடிகள்` : `Resend in ${otpTimer}s`}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={handleSendOtp}
                            disabled={isSendingOtp}
                            className="text-[11px] font-bold text-[#15803D] hover:underline cursor-pointer disabled:opacity-50"
                          >
                            {isTa ? "மீண்டும் OTP அனுப்புக" : "Resend OTP"}
                          </button>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpInput}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, "");
                            setOtpInput(val);
                            if (errors.otp) {
                              setErrors((prev) => {
                                const next = { ...prev };
                                delete next.otp;
                                return next;
                              });
                            }
                          }}
                          placeholder="• • • • • •"
                          className="flex-1 px-3 py-2 bg-white rounded-lg border border-[#86EFAC] focus:border-[#15803D] text-center font-mono font-black tracking-widest text-base text-[#14532D] outline-hidden"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          disabled={isVerifyingOtp || otpInput.length !== 6}
                          className={`text-xs font-bold px-4 py-2 rounded-lg shadow-xs transition-all flex items-center gap-1 ${
                            otpInput.length === 6 && !isVerifyingOtp
                              ? "bg-[#15803D] hover:bg-[#14532D] text-white cursor-pointer"
                              : "bg-[#CBD5E1] text-[#64748B] cursor-not-allowed"
                          }`}
                        >
                          {isVerifyingOtp ? (
                            <RotateCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isVerifyingOtp
                              ? isTa
                                ? "சரிபார்க்கிறது..."
                                : "Verifying..."
                              : isTa
                                ? "சரிபார்க்க"
                                : "Verify"}
                          </span>
                        </button>
                      </div>

                      {errors.otp && (
                        <p className="text-[11px] font-bold text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.otp}
                        </p>
                      )}
                    </div>
                  )}

                  {!otpSent && !otpVerified && errors.otp && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.otp}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    பாலினம் (Gender - Exactly 2 Genders) *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: "MALE" })}
                      className={`py-2.5 px-4 rounded-xl text-xs font-bold border-2 transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        formData.gender === "MALE"
                          ? "border-[#15803D] bg-[#DCFCE7]/60 text-[#14532D]"
                          : "border-[#E2E8F0] text-[#475569]"
                      }`}
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>ஆண் (MALE)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: "FEMALE" })}
                      className={`py-2.5 px-4 rounded-xl text-xs font-bold border-2 transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        formData.gender === "FEMALE"
                          ? "border-[#15803D] bg-[#DCFCE7]/60 text-[#14532D]"
                          : "border-[#E2E8F0] text-[#475569]"
                      }`}
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>பெண் (FEMALE)</span>
                    </button>
                  </div>
                </div>

                <DateOfBirthPicker
                  key={dobResetKey}
                  value={formData.dob}
                  onChange={(iso) => updateField("dob", iso)}
                  lang={lang}
                  error={errors.dob}
                />

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    {isTa ? "இரத்த வகை (Blood Group) *" : "Blood Group *"}
                  </label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => updateField("bloodGroup", e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm bg-white ${
                      errors.bloodGroup ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                  >
                    <option value="">{isTa ? "இரத்த வகை தேர்ந்தெடுக்கவும் (Select Blood Group)" : "Select Blood Group"}</option>
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                  {errors.bloodGroup && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.bloodGroup}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Family & Residence */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="border-b border-[#E2E8F0] pb-4">
                <h3 className="text-xl font-bold text-[#14532D]">
                  {isTa ? "படி 2: குடும்ப விவரங்கள் மற்றும் இருப்பிடம்" : "Step 2: Family & Residential Details"}
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  {isTa ? "அடையாள அட்டையின் பின்புறத்தில் அச்சிடப்படும் முகவரி விவரங்கள்." : "Address information for the back side of the member ID card."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    {isTa
                      ? "தந்தை / கணவர் பெயர் (Father's / Husband's Name) *"
                      : "Father's / Husband's Name *"}
                  </label>
                  <input
                    type="text"
                    value={formData.fatherName}
                    onChange={(e) => updateField("fatherName", e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm ${
                      errors.fatherName ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                    placeholder="e.g. K. Rangasamy"
                  />
                  {errors.fatherName && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.fatherName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    திருமண நிலை (Marital Status) *
                  </label>
                  <select
                    value={formData.maritalStatus}
                    onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#15803D] outline-hidden font-medium text-sm bg-white"
                  >
                    <option value="Unmarried">திருமணமாகாதவர் (Unmarried)</option>
                    <option value="Married">திருமணமானவர் (Married)</option>
                    <option value="Widowed">கைம்பெண் / விதவை (Widowed)</option>
                    <option value="Divorced">விவாகரத்து பெற்றவர் (Divorced)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    {isTa ? "சொந்த மாவட்டம் (Native District) *" : "Native District *"}
                  </label>
                  <select
                    value={formData.district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm bg-white ${
                      errors.district ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                  >
                    <option value="">{isTa ? "மாவட்டம் தேர்ந்தெடுக்கவும் (Select District)" : "Select District"}</option>
                    {Object.keys(TN_DISTRICTS_DATA).map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                  {errors.district && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.district}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    {isTa ? "சட்டமன்ற தொகுதி (Constituency) *" : "Constituency *"}
                  </label>
                  <select
                    value={formData.constituency}
                    onChange={(e) => setFormData({ ...formData, constituency: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#15803D] outline-hidden font-medium text-sm bg-white"
                  >
                    {!formData.district && (
                      <option value="">{isTa ? "முதலில் மாவட்டத்தை தேர்ந்தெடுக்கவும்" : "Select District First"}</option>
                    )}
                    {(TN_DISTRICTS_DATA[formData.district] || []).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    அஞ்சல் குறியீட்டு எண் (PIN Code - 6 Digits) *
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={formData.pincode}
                    onChange={(e) => updateField("pincode", e.target.value.replace(/\D/g, ""))}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm ${
                      errors.pincode ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                    placeholder="636004"
                  />
                  {errors.pincode && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.pincode}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    வீட்டு வகை & நில விவரம் (House & Land)
                  </label>
                  <input
                    type="text"
                    value={formData.landDetails}
                    onChange={(e) => setFormData({ ...formData, landDetails: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#15803D] outline-hidden font-medium text-sm"
                    placeholder="3.5 ஏக்கர் விவசாய நிலம் (சொந்த கிணறு & பாசனம்)"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    முழு வீட்டு முகவரி (Full Residential Address) *
                  </label>
                  <textarea
                    rows={3}
                    value={formData.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm ${
                      errors.address ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                    placeholder="கதவு எண், தெரு பெயர், கிராமம்/நகரம், அஞ்சல் குறியீட்டு எண்"
                  />
                  {errors.address && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.address}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Community Heritage & Career */}
          {step === 3 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="border-b border-[#E2E8F0] pb-4">
                <h3 className="text-xl font-bold text-[#14532D]">
                  {isTa ? "படி 3: சமுதாய பாரம்பரியம், குலம் மற்றும் தொழில் விவரங்கள்" : "Step 3: Heritage, Kulam & Profession"}
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  {isTa ? "சமூக கணக்கெடுப்பு மற்றும் வரன் தேடல் இணைப்புகளுக்கான விவரங்கள்." : "Community census and matrimonial verification data."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    {isTa ? "குலம் (Kulam / Sub-Caste) *" : "Kulam / Sub-Caste *"}
                  </label>
                  <select
                    value={formData.kulam}
                    onChange={(e) => updateField("kulam", e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm bg-white ${
                      errors.kulam ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                  >
                    <option value="">{isTa ? "குலம் தேர்ந்தெடுக்கவும் (Select Kulam)" : "Select Kulam"}</option>
                    {KULAM_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                  {errors.kulam && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.kulam}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    குலதெய்வம் திருக்கோவில் &amp; ஊர் (Kuladeivam Temple &amp; Oor) *
                  </label>
                  <input
                    type="text"
                    value={formData.kuladeivam}
                    onChange={(e) => updateField("kuladeivam", e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm ${
                      errors.kuladeivam ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                    placeholder="எ.கா. வீரபத்திரசாமி தொட்டம்மாள் — பூச்சியூர் (கோவை)"
                  />
                  {formData.kulam && (() => {
                    const suggestions = findKuladeivamSuggestionsForKulam(formData.kulam);
                    if (suggestions.length === 0) return null;
                    return (
                      <div className="mt-2 p-2.5 rounded-xl bg-[#F0FDF4] border border-[#15803D]/20">
                        <p className="text-[11px] font-bold text-[#14532D] mb-1.5">
                          {isTa
                            ? "உங்கள் குலத்திற்கான குலதெய்வம் & ஊர் பரிந்துரைகள் (கிளிக் செய்க):"
                            : "Suggested Kuladeivam & Oor for your Kulam (click to fill):"}
                        </p>
                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                          {suggestions.slice(0, 10).map((s) => {
                            const formatted = `${s.kuladeivamTa} — ${s.oorTa} (${s.districtTa})`;
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => updateField("kuladeivam", formatted)}
                                className="text-left text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white hover:bg-[#DCFCE7] text-[#14532D] border border-[#15803D]/25 transition-colors cursor-pointer"
                              >
                                🙏 {s.kuladeivamTa} • {s.oorTa} ({s.districtTa})
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                  {errors.kuladeivam && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.kuladeivam}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    கல்வித் தகுதி (Highest Education) *
                  </label>
                  <input
                    type="text"
                    value={formData.education}
                    onChange={(e) => updateField("education", e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm ${
                      errors.education ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                    placeholder="e.g. B.E, B.Sc, Diploma, 12th Std"
                  />
                  {errors.education && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.education}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    பணித் துறை (Employment Sector) *
                  </label>
                  <select
                    value={formData.professionSector}
                    onChange={(e) => setFormData({ ...formData, professionSector: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#15803D] outline-hidden font-medium text-sm bg-white"
                  >
                    <option value="PRIVATE">தனியார் நிறுவனம் (Private Sector)</option>
                    <option value="GOVERNMENT">அரசுப் பணி (Government / PSU)</option>
                    <option value="BUSINESS">சுயதொழில் / வணிகம் (Business / Self-Employed)</option>
                    <option value="AGRICULTURE">வேளாண்மை / கால்நடை (Agriculture / Livestock)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    பதவி / தொழில் (Job Title / Designation) *
                  </label>
                  <input
                    type="text"
                    value={formData.jobTitle}
                    onChange={(e) => updateField("jobTitle", e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl border outline-hidden font-medium text-sm ${
                      errors.jobTitle ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                    }`}
                    placeholder="e.g. Senior Software Engineer"
                  />
                  {errors.jobTitle && (
                    <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.jobTitle}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                    வீட்டு வகை & நிலம் (House & Land Details)
                  </label>
                  <input
                    type="text"
                    value={formData.landDetails}
                    onChange={(e) => setFormData({ ...formData, landDetails: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#15803D] outline-hidden font-medium text-sm"
                    placeholder="சொந்த வீடு, நிலம் விவரங்கள்"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Photo & Verification Consent */}
          {step === 4 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="border-b border-[#E2E8F0] pb-4">
                <h3 className="text-xl font-bold text-[#14532D]">
                  {isTa ? "படி 4: அடையாள அட்டை புகைப்படம் மற்றும் ஒப்புதல்" : "Step 4: ID Card Photo & Verification Consent"}
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  {isTa ? "பாஸ்போர்ட் அளவு தெளிவான புகைப்படத்தை பதிவேற்றவும்." : "Upload a clear passport-style photo for your official member ID card."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-8 items-center">
                <div className="sm:col-span-5 text-center">
                  <div className="w-36 h-44 mx-auto rounded-2xl overflow-hidden border-4 border-[#15803D] shadow-lg relative bg-[#FAFAF5]">
                    <Image
                      src={formData.photoUrl || "/images/member_avatar.png"}
                      alt="Uploaded Preview"
                      width={144}
                      height={176}
                      unoptimized={formData.photoUrl.startsWith("data:")}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs font-semibold text-[#14532D] mt-2">
                    {isTa ? "அடையாள அட்டை மாதிரி புகைப்படம்" : "Card Photo Specimen"}
                  </p>
                </div>

                <div className="sm:col-span-7 space-y-4">
                  <div className="p-4 rounded-2xl border-2 border-dashed border-[#15803D]/40 bg-[#DCFCE7]/20 text-center">
                    <Upload className="w-8 h-8 text-[#15803D] mx-auto mb-2" />
                    <span className="text-sm font-bold text-[#14532D] block">
                      புகைப்படத்தை மாற்ற (Upload / Change Photo)
                    </span>
                    <span className="text-xs text-[#475569] block mt-0.5">
                      JPG, PNG, WEBP (Max 5MB)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        void handlePhotoUpload(e.target.files?.[0]);
                      }}
                      className="mt-3 text-xs text-[#475569] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#15803D] file:text-white hover:file:bg-[#14532D]"
                    />
                    {errors.photo && (
                      <p className="text-[11px] font-bold text-red-600 mt-2 flex items-center justify-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.photo}
                      </p>
                    )}
                  </div>

                  <div className={`p-4 rounded-xl border ${errors.declaration ? "bg-red-50 border-red-400" : "bg-[#FEF9C3] border-[#FACC15]"}`}>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={declarationAgreed}
                        onChange={(e) => {
                          setDeclarationAgreed(e.target.checked);
                          if (errors.declaration) {
                            setErrors((prev) => {
                              const next = { ...prev };
                              delete next.declaration;
                              return next;
                            });
                          }
                        }}
                        className="mt-1 h-4 w-4 rounded-sm border-gray-300 text-[#15803D] focus:ring-[#15803D]"
                      />
                      <span className="text-xs text-[#1E293B] leading-relaxed">
                        <strong>சமுதாய உறுதிமொழி:</strong> நான் வழங்கியுள்ள அனைத்து தகவல்களும் முற்றிலும் உண்மையானவை என உறுதி கூறுகிறேன். தமிழ்நாடு குறும்பர் சமுதாய விதிகளுக்கு உட்பட்டு நடக்க ஒப்புக்கொள்கிறேன்.
                      </span>
                    </label>
                    {errors.declaration && (
                      <p className="text-[11px] font-bold text-red-600 mt-2 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.declaration}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Live Interactive Digital ID Card Generation */}
          {step === 5 && (
            <div className="space-y-8 animate-in zoom-in-95">
              <div className="text-center">
                <div className="inline-flex items-center gap-1.5 bg-[#DCFCE7] text-[#14532D] text-xs font-black px-3.5 py-1.5 rounded-full mb-2">
                  <Sparkles className="w-4 h-4 text-[#15803D]" />
                  <span>{isTa ? "உறுப்பினர் பதிவு வெற்றிகரமாக முடிந்தது!" : "Member ID Card Successfully Generated!"}</span>
                </div>
                {serverMember ? (
                  <div className="mt-1 block">
                    <span className="inline-flex items-center gap-1.5 bg-[#15803D] text-white text-[11px] font-bold px-3 py-1 rounded-full shadow-xs">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#FACC15]" />
                      <span>நேரடி சர்வர் பதிவேற்றம் உறுதி செய்யப்பட்டது (Server Registered: {serverMember.membershipId})</span>
                    </span>
                  </div>
                ) : (
                  <div className="mt-1 block">
                    <span className="inline-flex items-center gap-1.5 bg-[#FEF9C3] text-[#854D0E] border border-[#FACC15] text-[11px] font-bold px-3 py-1 rounded-full">
                      <span>{isTa ? "தற்காலிக மாதிரி அட்டை (சர்வர் இணைப்பு கிடைத்ததும் பதிவு செய்யவும்)" : "Local Preview Card (Backend API offline)"}</span>
                    </span>
                  </div>
                )}
                <h3 className="text-2xl font-black text-[#14532D]">
                  {isTa ? "உங்கள் அதிகாரப்பூர்வ குறும்பர் டிஜிட்டல் உறுப்பினர் அட்டை" : "Your Official Kurumbar Digital Member ID Card"}
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  {isTa ? "அட்டையின் முன் மற்றும் பின் பக்கங்களை பார்வையிட கீழே உள்ள சுழற்று பொத்தானை அழுத்தவும்." : "Click below to flip and inspect the front and back sides of the card."}
                </p>
              </div>

              {/* ID Card Display Component with Flip */}
              <div className="flex justify-center">
                <div className="w-full max-w-md">
                  {/* Front Side */}
                  {!showCardBack ? (
                    <div className="bg-gradient-to-br from-[#14532D] via-[#15803D] to-[#14532D] text-white rounded-3xl p-6 shadow-2xl border-4 border-[#FACC15] relative overflow-hidden transition-all">
                      {/* Watermark Monogram */}
                      <div className="absolute -right-6 -bottom-6 opacity-10 pointer-events-none">
                        <span className="text-9xl font-black">K</span>
                      </div>

                      {/* Header */}
                      <div className="flex items-center justify-between border-b border-white/20 pb-3 mb-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 bg-white rounded-xl p-1 flex items-center justify-center">
                            <Image
                              src="/brand/logo.png"
                              alt="Kurumbar Logo"
                              width={36}
                              height={36}
                            />
                          </div>
                          <div>
                            <h4 className="font-extrabold text-xs tracking-wider text-white">
                              KURUMBAR COMMUNITY PLATFORM
                            </h4>
                            <p className="text-[10px] text-[#FACC15] font-bold">
                              குறும்பர் சமுதாய டிஜிட்டல் அடையாள அட்டை
                            </p>
                          </div>
                        </div>
                        {(() => {
                          const rawStatus = (serverMember?.status || "PREVIEW").toUpperCase();
                          const badgeClass =
                            rawStatus === "APPROVED"
                              ? "bg-[#22C55E] text-[#14532D]"
                              : rawStatus === "PENDING"
                                ? "bg-[#FACC15] text-[#14532D]"
                                : "bg-white/20 text-white";
                          const badgeLabel =
                            rawStatus === "APPROVED"
                              ? "VERIFIED"
                              : rawStatus === "PENDING"
                                ? "PENDING KYC"
                                : "PREVIEW";
                          return (
                            <div
                              className={`${badgeClass} text-[9px] font-black px-2 py-0.5 rounded-full uppercase shadow-xs`}
                            >
                              {badgeLabel}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Content */}
                      <div className="grid grid-cols-12 gap-3.5 items-center">
                        <div className="col-span-4 text-center">
                          <div className="w-24 h-28 mx-auto rounded-xl overflow-hidden border-2 border-[#FACC15] shadow-inner bg-white">
                            <Image
                              src={formData.photoUrl || "/images/member_avatar.png"}
                              alt="Member Photo"
                              width={96}
                              height={112}
                              unoptimized={formData.photoUrl.startsWith("data:")}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="inline-block mt-1 text-[9px] font-black bg-[#FACC15] text-[#14532D] px-2 py-0.5 rounded-full">
                            {formData.gender === "MALE" ? "MALE • ஆண்" : "FEMALE • பெண்"}
                          </span>
                        </div>

                        <div className="col-span-8 space-y-1 text-xs">
                          <div>
                            <span className="text-white/60 text-[10px] block">பெயர் (Name)</span>
                            <span className="font-bold text-white text-sm">{formData.nameTa}</span>
                            <span className="text-white/80 text-[11px] block">{formData.nameEn}</span>
                          </div>
                          <div>
                            <span className="text-white/60 text-[10px] block">
                              தந்தை / கணவர் பெயர் (Father&apos;s Name)
                            </span>
                            <span className="font-semibold text-white/95">{formData.fatherName}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-white/60 text-[10px] block">பிறந்த தேதி (DOB)</span>
                              <span className="font-semibold text-white">{formatDobDisplay(formData.dob)}</span>
                            </div>
                            <div>
                              <span className="text-white/60 text-[10px] block">இரத்த வகை (Blood)</span>
                              <span className="font-bold text-[#FACC15]">{formData.bloodGroup}</span>
                            </div>
                          </div>
                          <div>
                            <span className="text-white/60 text-[10px] block">மாவட்டம் (District)</span>
                            <span className="font-semibold text-white">{formData.district}</span>
                          </div>
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between bg-black/25 -mx-6 -mb-6 p-4 rounded-b-2xl">
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-[#FACC15] font-black block">
                            MEMBER ID NO
                          </span>
                          <span className="text-base font-mono font-black text-white tracking-widest">
                            {getMemberId()}
                          </span>
                        </div>

                        {/* Scannable ISO/IEC 18004 QR Code */}
                        <div className="bg-white p-1.5 rounded-lg shadow-xs">
                          <img
                            src={generateQrDataUrl(getVerifyUrl(), {
                              fgColor: "#14532D",
                              bgColor: "#FFFFFF",
                              quietZone: 2,
                            })}
                            alt={`QR Code for ${getMemberId()}`}
                            className="w-14 h-14 block"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Back Side */
                    <div className="bg-gradient-to-br from-[#166534] via-[#14532D] to-[#0f3d20] text-white rounded-3xl p-6 shadow-2xl border-4 border-[#FACC15] relative overflow-hidden transition-all">
                      <div className="border-b border-white/20 pb-2 mb-3 flex items-center justify-between">
                        <span className="text-xs font-black uppercase text-[#FACC15] tracking-wider">
                          RESIDENTIAL & COMMUNITY DATA
                        </span>
                        <span className="text-[10px] text-white/70">பின்பக்கம் (BACK SIDE)</span>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div>
                          <span className="text-white/60 text-[10px] block font-semibold">இருப்பிட முகவரி (Address):</span>
                          <p className="text-white font-medium leading-relaxed">{formData.address}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div>
                            <span className="text-white/60 text-[10px] block">சட்டமன்ற தொகுதி:</span>
                            <span className="font-semibold text-white/90">{formData.constituency}</span>
                          </div>
                          <div>
                            <span className="text-white/60 text-[10px] block">அஞ்சல் எண்:</span>
                            <span className="font-semibold text-[#FACC15]">{formData.pincode}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/10">
                          <div>
                            <span className="text-white/60 text-[10px] block">குலம் (Kulam):</span>
                            <span className="font-semibold text-white">{formData.kulam}</span>
                          </div>
                          <div>
                            <span className="text-white/60 text-[10px] block">பணி / தொழில்:</span>
                            <span className="font-semibold text-white">{formData.jobTitle}</span>
                          </div>
                        </div>
                        <div className="pt-1">
                          <span className="text-white/60 text-[10px] block">குலதெய்வம் (Kuladeivam):</span>
                          <span className="font-semibold text-white/90">{formData.kuladeivam}</span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/20 bg-black/25 -mx-6 -mb-6 p-4 rounded-b-2xl flex items-center justify-between text-[10px] text-white/80">
                        <div>
                          <span>வழங்கிய தேதி: {issuedDateLabel}</span>
                          <span className="block text-[#FACC15] font-bold">செல்லுபடியாகும் காலம்: ஆயுள் முழுதும்</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold block text-white">மாநில செயலாளர்</span>
                          <span className="text-[9px] text-[#FACC15]">தமிழ்நாடு குறும்பர் சங்கம்</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Flip button */}
                  <div className="mt-4 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowCardBack(!showCardBack)}
                      className="inline-flex items-center gap-2 bg-white text-[#14532D] text-xs font-bold px-4 py-2 rounded-xl border border-[#E2E8F0] shadow-xs hover:bg-[#FAFAF5]"
                    >
                      <RotateCw className="w-4 h-4 text-[#15803D]" />
                      <span>{showCardBack ? "முன்பக்கத்தை பார்க்க (Show Front)" : "பின்பக்கத்தை பார்க்க (Show Back)"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Buttons for ID Card */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={triggerPrint}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#15803D] hover:bg-[#14532D] text-white text-sm font-bold px-6 py-3 rounded-xl shadow-md transition-all"
                >
                  <Download className="w-4 h-4 text-[#FACC15]" />
                  <span>அட்டையை பதிவிறக்குக (Download / Print ID)</span>
                </button>
                <Link
                  href={`/verify/${encodeURIComponent(getMemberId())}`}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white text-[#14532D] border-2 border-[#15803D] text-sm font-bold px-6 py-3 rounded-xl hover:bg-[#DCFCE7]/40 shadow-xs"
                >
                  <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                  <span>பொது சரிபார்ப்பு காண்க (Verify QR Online)</span>
                </Link>
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="w-full sm:w-auto text-xs text-[#475569] font-semibold hover:text-[#14532D] underline cursor-pointer"
                >
                  புதிய உறுப்பினர் பதிவு செய்க
                </button>
              </div>
            </div>
          )}

          {/* Server Submission Error Banner */}
          {step < 5 && submitError && (
            <div className="mt-6 p-4 rounded-xl bg-red-50 border border-red-300 text-xs font-bold text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Stepper Navigation Buttons (for steps 1-4) */}
          {step < 5 && (
            <div className="mt-8 pt-6 border-t border-[#E2E8F0] flex items-center justify-between">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-bold text-[#1E293B] hover:bg-[#FAFAF5] disabled:opacity-50"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>முந்தைய படி (Back)</span>
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => void handleNext()}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 bg-[#15803D] hover:bg-[#14532D] disabled:bg-[#94A3B8] text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin text-[#FACC15]" />
                    <span>{isTa ? "பதிவு செய்கிறது..." : "Registering..."}</span>
                  </>
                ) : (
                  <>
                    <span>{step === 4 ? "டிஜிட்டல் அட்டை உருவாக்குக (Generate ID Card)" : "அடுத்த படி (Continue)"}</span>
                    <ArrowRight className="w-4 h-4 text-[#FACC15]" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
