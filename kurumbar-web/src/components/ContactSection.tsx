"use client";

import { useState } from "react";
import {
  PhoneCall,
  Mail,
  Clock,
  Send,
  CheckCircle2,
  Building,
  AlertTriangle,
  RotateCw,
  MessageCircle,
} from "lucide-react";
import { TN_DISTRICTS_DATA } from "@/data/mockData";
import { getPublicApiBaseUrl } from "@/lib/apiConfig";
import { parseEncryptedResponse, secureApiFetch } from "@/lib/secureTransport";
import { buildKurumbarWhatsAppUrl } from "@/components/FloatingWhatsAppButton";
import { useSiteSettings } from "@/lib/siteSettings";

interface ContactProps {
  lang: "ta" | "en";
}

export default function ContactSection({ lang }: ContactProps) {
  const isTa = lang === "ta";
  const settings = useSiteSettings();
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [ticketId, setTicketId] = useState<string>("");
  const [submittedEnquiry, setSubmittedEnquiry] = useState<{
    id: string;
    name: string;
    mobile: string;
    district: string;
    subject: string;
    message: string;
    emailSent: boolean;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [contactData, setContactData] = useState({
    name: "",
    mobile: "",
    district: "Salem (சேலம்)",
    subject: "Member Registration",
    message: "",
  });

  const updateContactField = (field: string, value: string) => {
    setContactData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) setSubmitError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const nextErrors: Record<string, string> = {};

    if (!contactData.name.trim() || contactData.name.trim().length < 2) {
      nextErrors.name = isTa
        ? "தங்கள் பெயரை சரியாக உள்ளிடவும் (குறைந்தது 2 எழுத்துக்கள்)"
        : "Please enter your name (min 2 characters)";
    }

    const mobileRegex = /^[6-9]\d{9}$/;
    if (!mobileRegex.test(contactData.mobile.trim())) {
      nextErrors.mobile = isTa
        ? "சரியான 10 இலக்க இந்திய கைபேசி எண்ணை உள்ளிடவும் (6, 7, 8, 9 இல் துவங்க வேண்டும்)"
        : "Please enter a valid 10-digit Indian mobile number";
    }

    if (!contactData.message.trim() || contactData.message.trim().length < 8) {
      nextErrors.message = isTa
        ? "செய்தியை விரிவாக உள்ளிடவும் (குறைந்தது 8 எழுத்துக்கள்)"
        : "Please enter your query message (min 8 characters)";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError("");
    setIsSubmitting(true);

    try {
      const payload = {
        name: contactData.name.trim(),
        mobile: contactData.mobile.trim(),
        district: contactData.district.trim(),
        subject: contactData.subject.trim(),
        message: contactData.message.trim(),
      };
      const apiUrl = getPublicApiBaseUrl();
      const res = await secureApiFetch(`${apiUrl}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = await parseEncryptedResponse<{
          message?: string | string[];
        }>(res).catch(() => ({} as { message?: string | string[] }));
        const msg = Array.isArray(errBody.message)
          ? errBody.message.join(", ")
          : errBody.message;
        setSubmitError(
          msg ||
            (isTa
              ? "செய்தியை அனுப்ப முடியவில்லை. சிறிது நேரம் கழித்து முயற்சிக்கவும்."
              : "Could not submit your enquiry. Please try again shortly."),
        );
        return;
      }

      const data = await parseEncryptedResponse<{ id?: string; emailSent?: boolean }>(res);
      const savedId = data.id || "";
      const savedDetails = {
        id: savedId,
        ...payload,
        emailSent: Boolean(data.emailSent),
      };
      setTicketId(savedId);
      setSubmittedEnquiry(savedDetails);
      setSubmitted(true);
      setContactData({
        name: "",
        mobile: "",
        district: "Salem (சேலம்)",
        subject: "Member Registration",
        message: "",
      });

      const waMessage = [
        "வணக்கம்! குறும்பர் சமுதாய இணையதள வினவல்:",
        ...(savedId ? [`பதிவு எண்: ${savedId}`] : []),
        `பெயர்: ${savedDetails.name}`,
        `கைபேசி: ${savedDetails.mobile}`,
        `மாவட்டம்: ${savedDetails.district}`,
        `கோரிக்கை வகை: ${savedDetails.subject}`,
        `செய்தி: ${savedDetails.message}`,
      ].join("\n");
      const waUrl = buildKurumbarWhatsAppUrl(waMessage, settings.whatsappNumber);
      window.open(waUrl, "_blank", "noopener,noreferrer");
    } catch {
      setSubmitError(
        isTa
          ? "சேவையகத்தை தொடர்பு கொள்ள முடியவில்லை. தயவுசெய்து +91 73053 47667 என்ற எண்ணில் அழைக்கவும்."
          : "Unable to reach the server right now. Please try again or call +91 73053 47667.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-16 lg:py-24 bg-[#FAFAF5] border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 bg-[#DCFCE7] text-[#14532D] text-xs font-bold px-3.5 py-1.5 rounded-full mb-3 border border-[#15803D]/20">
            <Mail className="w-4 h-4 text-[#15803D]" />
            <span>{isTa ? "தொடர்பு கொள்ள & உதவி மையம்" : "Contact & Support"}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-[#14532D] tracking-tight">
            {isTa ? "சமுதாய தலைமையக தொடர்பு விவரங்கள்" : "Connect with the Community Team"}
          </h2>
          <p className="text-base text-[#475569] mt-3">
            {isTa
              ? "உறுப்பினர் சேர்க்கை, அடையாள அட்டை, வரன் தேடல் அல்லது சமுதாய உதவிகளுக்கு எங்களை எப்போது வேண்டுமானாலும் தொடர்பு கொள்ளலாம்."
              : "Have queries regarding membership registration, digital ID card issuance, or matrimony verification? Our team is here to assist you."}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Office Contacts */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md border border-[#E2E8F0] space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                  <Building className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-extrabold text-base text-[#14532D]">
                    தலைமை அலுவலக முகவரி (Head Office)
                  </h4>
                  <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
                    {isTa ? settings.officeAddressTa : settings.officeAddressEn}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                  <PhoneCall className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-extrabold text-base text-[#14532D]">
                    கைபேசி &amp; வாட்ஸ்அப் உதவி எண்கள்
                  </h4>
                  <p className="text-xs text-[#475569] mt-1.5">
                    தலைமைச் செயலகம்: <strong className="text-[#14532D]">{settings.helplinePhone}</strong><br />
                    வரன் &amp; சேவை மையம்: <strong className="text-[#14532D]">{settings.helplinePhone}</strong>
                  </p>
                  <a
                    href={buildKurumbarWhatsAppUrl(undefined, settings.whatsappNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp: {settings.helplinePhone}</span>
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                  <Mail className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-extrabold text-base text-[#14532D]">
                    மின்னஞ்சல் முகவரிகள் (Official Email)
                  </h4>
                  <p className="text-xs text-[#475569] mt-1.5">
                    பொது தொடர்பு: <strong className="text-[#14532D]">{settings.contactEmail}</strong><br />
                    அலுவலகம்: <strong className="text-[#14532D]">{settings.supportEmail}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-extrabold text-base text-[#14532D]">
                    வேலை நேரம் (Office Hours)
                  </h4>
                  <p className="text-xs text-[#475569] mt-1.5">
                    திங்கள் முதல் சனி வரை: காலை 9:30 - மாலை 6:30 மணி வரை<br />
                    (ஞாயிறு: காலை 8:00 - மதியம் 12:00 மணி வரை)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md border border-[#E2E8F0]">
              <h3 className="text-xl font-bold text-[#14532D] mb-2">
                {isTa ? "உங்கள் சந்தேகங்கள் மற்றும் கருத்துக்களை அனுப்புக" : "Send an Enquiry to the Team"}
              </h3>
              <p className="text-xs text-[#475569] mb-6">
                {isTa
                  ? "கீழே உள்ள படிவத்தை பூர்த்தி செய்து அனுப்பவும். எங்களது சமுதாய ஒருங்கிணைப்பாளர் உங்களை தொடர்பு கொள்வார்."
                  : "Fill out the inquiry form and our representative will get back to you promptly."}
              </p>

              {submitted ? (
                <div className="bg-[#DCFCE7] rounded-2xl p-6 text-center space-y-3 border border-[#15803D]/20 animate-in zoom-in-95">
                  <div className="w-12 h-12 rounded-full bg-[#15803D] text-white flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="font-extrabold text-base text-[#14532D]">
                    {isTa ? "உங்கள் செய்தி வெற்றிகரமாக பதிவு செய்யப்பட்டது!" : "Your enquiry has been received!"}
                  </h4>
                  {ticketId && (
                    <p className="text-xs font-mono font-bold text-[#15803D]">
                      {isTa ? "பதிவு எண்:" : "Reference ID:"} {ticketId}
                    </p>
                  )}
                  <p className="text-xs text-[#1E293B] max-w-md mx-auto leading-relaxed">
                    {isTa
                      ? "நன்றி. உங்களது கோரிக்கை எங்களது சமுதாய உதவி மையத்தில் சேமிக்கப்பட்டுள்ளது. விரைவில் தங்களை தொடர்பு கொள்வோம்."
                      : "Thank you. Your enquiry has been saved to our community support desk and our coordinator will contact you soon."}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={buildKurumbarWhatsAppUrl(
                        submittedEnquiry
                          ? [
                              "வணக்கம்! குறும்பர் சமுதாய இணையதள வினவல்:",
                              ...(submittedEnquiry.id
                                ? [`பதிவு எண்: ${submittedEnquiry.id}`]
                                : []),
                              `பெயர்: ${submittedEnquiry.name}`,
                              `கைபேசி: ${submittedEnquiry.mobile}`,
                              `மாவட்டம்: ${submittedEnquiry.district}`,
                              `கோரிக்கை வகை: ${submittedEnquiry.subject}`,
                              `செய்தி: ${submittedEnquiry.message}`,
                            ].join("\n")
                          : `குறும்பர் இணையதள வினவல்${ticketId ? ` (${ticketId})` : ""}: விரைவான உதவி தேவை.`,
                        settings.whatsappNumber,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold shadow-xs"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>
                        {isTa
                          ? `WhatsApp-ல் அனுப்ப (${settings.helplinePhone})`
                          : `Send via WhatsApp (${settings.helplinePhone})`}
                      </span>
                    </a>
                    <a
                      href={`mailto:${encodeURIComponent(settings.contactEmail)},${encodeURIComponent(settings.supportEmail)}?subject=${encodeURIComponent(
                        `[Kurumbar Enquiry] ${submittedEnquiry?.subject || "General Query"} - ${submittedEnquiry?.name || ""}`,
                      )}&body=${encodeURIComponent(
                        submittedEnquiry
                          ? [
                              `Reference ID: ${submittedEnquiry.id || "N/A"}`,
                              `Name: ${submittedEnquiry.name}`,
                              `Mobile: ${submittedEnquiry.mobile}`,
                              `District: ${submittedEnquiry.district}`,
                              `Subject: ${submittedEnquiry.subject}`,
                              "",
                              "Message:",
                              submittedEnquiry.message,
                            ].join("\n")
                          : "",
                      )}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#14532D] hover:bg-[#15803D] text-white text-xs font-extrabold shadow-xs"
                    >
                      <Mail className="w-4 h-4 text-[#FACC15]" />
                      <span>
                        {isTa ? "மின்னஞ்சல் அனுப்ப (Send Email)" : "Send via Email"}
                      </span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setTicketId("");
                        setSubmittedEnquiry(null);
                      }}
                      className="text-xs font-bold text-[#15803D] underline cursor-pointer"
                    >
                      {isTa ? "மற்றொரு செய்தி அனுப்ப" : "Send another message"}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                  {submitError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                        உங்கள் பெயர் (Your Name) *
                      </label>
                      <input
                        type="text"
                        value={contactData.name}
                        onChange={(e) => updateContactField("name", e.target.value)}
                        className={`w-full px-4 py-2.5 rounded-xl border outline-hidden text-sm ${
                          errors.name ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                        }`}
                        placeholder="எ.கா. மு. கார்த்திகேயன்"
                      />
                      {errors.name && (
                        <p className="text-[11px] font-bold text-red-600 mt-1">{errors.name}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                        கைபேசி எண் (Mobile Number) *
                      </label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={contactData.mobile}
                        onChange={(e) =>
                          updateContactField("mobile", e.target.value.replace(/\D/g, ""))
                        }
                        className={`w-full px-4 py-2.5 rounded-xl border outline-hidden text-sm ${
                          errors.mobile ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                        }`}
                        placeholder="9876543210"
                      />
                      {errors.mobile && (
                        <p className="text-[11px] font-bold text-red-600 mt-1">{errors.mobile}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                        மாவட்டம் (District) *
                      </label>
                      <select
                        value={contactData.district}
                        onChange={(e) => updateContactField("district", e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#15803D] outline-hidden text-sm bg-white"
                      >
                        {Object.keys(TN_DISTRICTS_DATA).map((dist) => (
                          <option key={dist} value={dist}>
                            {dist}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                        கோரிக்கை வகை (Subject) *
                      </label>
                      <select
                        value={contactData.subject}
                        onChange={(e) => updateContactField("subject", e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#15803D] outline-hidden text-sm bg-white"
                      >
                        <option value="Member Registration">உறுப்பினர் சேர்க்கை &amp; அட்டை</option>
                        <option value="Matrimony Assistance">வரன் தேடல் உதவி</option>
                        <option value="Livestock & Trade">கால்நடை &amp; கம்பளி விற்பனை</option>
                        <option value="Job Opportunity">வேலைவாய்ப்பு தகவல்</option>
                        <option value="Temple & Festival">கோவில் விழா அறிவிப்பு</option>
                        <option value="General Query">இதர உதவிகள்</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                      செய்தி / வினவல் (Message / Query) *
                    </label>
                    <textarea
                      rows={4}
                      value={contactData.message}
                      onChange={(e) => updateContactField("message", e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-xl border outline-hidden text-sm ${
                        errors.message ? "border-red-500 bg-red-50/30" : "border-[#E2E8F0] focus:border-[#15803D]"
                      }`}
                      placeholder="தங்களுக்கு தேவையான தகவலை இங்கே சுருக்கமாக குறிப்பிடவும்..."
                    />
                    {errors.message && (
                      <p className="text-[11px] font-bold text-red-600 mt-1">{errors.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 bg-[#15803D] hover:bg-[#14532D] disabled:opacity-60 text-white font-bold text-sm py-3 px-6 rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <RotateCw className="w-4 h-4 animate-spin text-[#FACC15]" />
                        <span>{isTa ? "அனுப்பப்படுகிறது..." : "Submitting..."}</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 text-[#FACC15]" />
                        <span>{isTa ? "செய்தியை அனுப்புக (Submit Message)" : "Submit Message"}</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
