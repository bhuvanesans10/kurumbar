"use client";

import { useState, useEffect } from "react";
import { SAMPLE_JOBS, TN_DISTRICTS_DATA } from "@/data/mockData";
import { getPublicApiBaseUrl } from "@/lib/apiConfig";
import { parseEncryptedResponse, secureApiFetch } from "@/lib/secureTransport";
import {
  Briefcase,
  Clock,
  PhoneCall,
  Building2,
  PlusCircle,
  X,
  RotateCw,
  AlertTriangle,
  CheckCircle2,
  Mail,
} from "lucide-react";

interface JobsProps {
  lang: "ta" | "en";
}

type ApiJobType =
  | "FULL_TIME"
  | "PART_TIME"
  | "GOVERNMENT"
  | "APPRENTICESHIP"
  | "CONTRACT";

interface DisplayJobItem {
  id: string;
  title: string;
  company: string;
  district: string;
  location: string;
  jobType: ApiJobType;
  salaryText: string;
  experience: string;
  contactMobile: string;
  contactEmail?: string;
  description: string;
}

const JOB_TYPE_META: Record<ApiJobType, { ta: string; en: string }> = {
  FULL_TIME: { ta: "முழுநேரப் பணி", en: "Full-Time" },
  PART_TIME: { ta: "பகுதிநேரம்", en: "Part-Time" },
  GOVERNMENT: { ta: "அரசுப் பணி", en: "Government" },
  APPRENTICESHIP: { ta: "தொழிற்பயிற்சி", en: "Apprenticeship" },
  CONTRACT: { ta: "ஒப்பந்தப் பணி", en: "Contract" },
};

const INITIAL_JOBS: DisplayJobItem[] = SAMPLE_JOBS.map((j) => ({
  id: j.id,
  title: j.title,
  company: j.company,
  district: j.district,
  location: j.district,
  jobType: (j.jobType in JOB_TYPE_META ? j.jobType : "FULL_TIME") as ApiJobType,
  salaryText: j.salaryText,
  experience: j.experience,
  contactMobile: j.contactMobile,
  description: j.description,
}));

export default function JobsSection({ lang }: JobsProps) {
  const isTa = lang === "ta";
  const [jobs, setJobs] = useState<DisplayJobItem[]>(INITIAL_JOBS);
  const [typeFilter, setTypeFilter] = useState<string>("ALL");

  // Post Job Modal State
  const [showPostModal, setShowPostModal] = useState<boolean>(false);
  const [isPosting, setIsPosting] = useState<boolean>(false);
  const [postError, setPostError] = useState<string>("");
  const [postSuccess, setPostSuccess] = useState<string>("");
  const [jobForm, setJobForm] = useState<{
    titleTa: string;
    titleEn: string;
    company: string;
    district: string;
    location: string;
    jobType: ApiJobType;
    salaryRange: string;
    experience: string;
    education: string;
    description: string;
    contactPhone: string;
    contactEmail: string;
  }>({
    titleTa: "",
    titleEn: "",
    company: "",
    district: "Coimbatore (கோயம்புத்தூர்)",
    location: "",
    jobType: "FULL_TIME",
    salaryRange: "",
    experience: "",
    education: "",
    description: "",
    contactPhone: "",
    contactEmail: "",
  });

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const apiUrl = getPublicApiBaseUrl();
        const res = await secureApiFetch(`${apiUrl}/jobs?limit=50`);
        if (res.ok) {
          const data = await parseEncryptedResponse<{
            items?: Array<{
              id: string;
              titleTa: string;
              titleEn: string;
              company: string;
              district: string;
              location: string;
              jobType: string;
              salaryRange?: string | null;
              experience?: string | null;
              contactPhone?: string | null;
              contactEmail?: string | null;
              description?: string | null;
            }>;
          }>(res);
          if (data.items && Array.isArray(data.items) && data.items.length > 0) {
            const mapped: DisplayJobItem[] = data.items.map((j) => {
              const jt = (
                j.jobType in JOB_TYPE_META ? j.jobType : "FULL_TIME"
              ) as ApiJobType;
              return {
                id: j.id,
                title: isTa ? j.titleTa : j.titleEn || j.titleTa,
                company: j.company,
                district: j.district,
                location: j.location || j.district,
                jobType: jt,
                salaryText:
                  j.salaryRange || (isTa ? "தகுதிக்கேற்ப" : "Best in Industry"),
                experience:
                  j.experience || (isTa ? "அனுபவம் தேவையில்லை" : "Entry Level"),
                contactMobile: j.contactPhone || "",
                contactEmail: j.contactEmail || undefined,
                description: j.description || "",
              };
            });
            setJobs(mapped);
          }
        }
      } catch {
        // fallback to SAMPLE_JOBS
      }
    };
    void fetchJobs();
  }, [isTa]);

  const handlePostJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPosting) return;
    setPostError("");

    if (!jobForm.titleTa.trim() || !jobForm.titleEn.trim() || !jobForm.company.trim()) {
      setPostError(
        isTa
          ? "பணிப் பெயர் (தமிழ் & ஆங்கிலம்) மற்றும் நிறுவனத்தின் பெயரை உள்ளிடவும்."
          : "Please enter Tamil title, English title, and company name.",
      );
      return;
    }
    if (
      jobForm.contactPhone.trim() &&
      !/^[6-9]\d{9}$/.test(jobForm.contactPhone.trim())
    ) {
      setPostError(
        isTa
          ? "சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்."
          : "Please enter a valid 10-digit Indian mobile number.",
      );
      return;
    }

    setIsPosting(true);
    try {
      const apiUrl = getPublicApiBaseUrl();
      const res = await secureApiFetch(`${apiUrl}/jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleTa: jobForm.titleTa.trim(),
          titleEn: jobForm.titleEn.trim(),
          company: jobForm.company.trim(),
          district: jobForm.district.trim(),
          location: jobForm.location.trim() || jobForm.district.trim(),
          jobType: jobForm.jobType,
          salaryRange: jobForm.salaryRange.trim() || undefined,
          experience: jobForm.experience.trim() || undefined,
          education: jobForm.education.trim() || undefined,
          description: jobForm.description.trim() || undefined,
          contactPhone: jobForm.contactPhone.trim() || undefined,
          contactEmail: jobForm.contactEmail.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const errBody = await parseEncryptedResponse<{
          message?: string | string[];
        }>(res).catch(() => ({} as { message?: string | string[] }));
        setPostError(
          Array.isArray(errBody.message)
            ? errBody.message.join(", ")
            : errBody.message || "Failed to post job opening.",
        );
        return;
      }

      const created = await parseEncryptedResponse<{
        id: string;
        titleTa: string;
        titleEn: string;
        company: string;
        district: string;
        location: string;
        jobType: ApiJobType;
        salaryRange?: string | null;
        experience?: string | null;
        contactPhone?: string | null;
        contactEmail?: string | null;
        description?: string | null;
      }>(res);

      const mapped: DisplayJobItem = {
        id: created.id,
        title: isTa ? created.titleTa : created.titleEn,
        company: created.company,
        district: created.district,
        location: created.location,
        jobType: created.jobType,
        salaryText:
          created.salaryRange || (isTa ? "தகுதிக்கேற்ப" : "Best in Industry"),
        experience:
          created.experience || (isTa ? "அனுபவம் தேவையில்லை" : "Entry Level"),
        contactMobile: created.contactPhone || "",
        contactEmail: created.contactEmail || undefined,
        description: created.description || "",
      };
      setJobs((prev) => [mapped, ...prev]);
      setPostSuccess(
        isTa
          ? "வேலைவாய்ப்பு அறிவிப்பு வெற்றிகரமாக வெளியிடப்பட்டது!"
          : "Job opening published successfully!",
      );
      setShowPostModal(false);
      setJobForm({
        titleTa: "",
        titleEn: "",
        company: "",
        district: "Coimbatore (கோயம்புத்தூர்)",
        location: "",
        jobType: "FULL_TIME",
        salaryRange: "",
        experience: "",
        education: "",
        description: "",
        contactPhone: "",
        contactEmail: "",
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

  const filteredJobs = jobs.filter(
    (j) => typeFilter === "ALL" || j.jobType === typeFilter,
  );

  return (
    <section id="jobs" className="py-16 lg:py-24 bg-[#FAFAF5] border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 bg-[#DCFCE7] text-[#14532D] text-xs font-bold px-3.5 py-1.5 rounded-full mb-3 border border-[#15803D]/20">
            <Briefcase className="w-4 h-4 text-[#15803D]" />
            <span>{isTa ? "குறும்பர் சமுதாய வேலைவாய்ப்பு மையம்" : "Community Career & Job Portal"}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-[#14532D] tracking-tight">
            {isTa ? "சமூக இளைஞர்களுக்கான வேலைவாய்ப்புகள்" : "Career Opportunities for Youth"}
          </h2>
          <p className="text-base text-[#475569] mt-3">
            {isTa
              ? "குறும்பர் தொழிலதிபர்கள், நிறுவனங்கள் மற்றும் தொழில் முனைவோர் வழங்கும் நேரடி வேலைவாய்ப்புகள். தகுதியுள்ள நபர்கள் நேரடியாக தொடர்பு கொண்டு பணியில் சேரலாம்."
              : "Direct employment opportunities posted by community businesses, institutions, and entrepreneurs across Tamil Nadu with direct employer contact."}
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
              <span>{isTa ? "வேலைவாய்ப்பு பதிவேற்றுக (Post a Job)" : "Post a Job Opening"}</span>
            </button>
          </div>

          {postSuccess && (
            <div className="mt-4 inline-flex items-center gap-2 bg-[#DCFCE7] text-[#14532D] border border-[#15803D]/25 px-4 py-2 rounded-xl text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
              <span>{postSuccess}</span>
            </div>
          )}

          {/* Job Type Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            <button
              type="button"
              onClick={() => setTypeFilter("ALL")}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                typeFilter === "ALL"
                  ? "bg-[#15803D] text-white shadow-md"
                  : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-[#DCFCE7]/50"
              }`}
            >
              {isTa ? "அனைத்தும்" : "All Types"}
            </button>
            {(Object.keys(JOB_TYPE_META) as ApiJobType[]).map((jt) => (
              <button
                key={jt}
                type="button"
                onClick={() => setTypeFilter(jt)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  typeFilter === jt
                    ? "bg-[#15803D] text-white shadow-md"
                    : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-[#DCFCE7]/50"
                }`}
              >
                {isTa ? JOB_TYPE_META[jt].ta : JOB_TYPE_META[jt].en}
              </button>
            ))}
          </div>
        </div>

        {/* Jobs List Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredJobs.length === 0 ? (
            <div className="col-span-full text-center py-10 text-sm text-[#64748B]">
              {isTa
                ? "இந்த பிரிவில் தற்போது வேலைவாய்ப்புகள் இல்லை."
                : "No openings in this category yet."}
            </div>
          ) : (
            filteredJobs.map((job) => {
              const typeMeta = JOB_TYPE_META[job.jobType] ?? JOB_TYPE_META.FULL_TIME;
              return (
                <div
                  key={job.id}
                  className="bg-white rounded-3xl p-6 shadow-md hover:shadow-xl border border-[#E2E8F0] transition-all flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="inline-flex items-center gap-1.5 bg-[#DCFCE7] text-[#14532D] text-[11px] font-bold px-2.5 py-1 rounded-full">
                        <Clock className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>{isTa ? typeMeta.ta : typeMeta.en}</span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#475569] bg-[#FAFAF5] px-2.5 py-1 rounded-lg border border-[#E2E8F0]">
                        {job.district}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-extrabold text-base text-[#14532D] leading-snug">
                        {job.title}
                      </h4>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[#475569] mt-1.5">
                        <Building2 className="w-4 h-4 text-[#15803D]" />
                        <span>{job.company}</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#FAFAF5] border border-[#E2E8F0] space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#475569]">{isTa ? "சம்பளம்:" : "Salary:"}</span>
                        <span className="font-bold text-[#15803D] text-right">
                          {job.salaryText}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#475569]">{isTa ? "அனுபவம்:" : "Experience:"}</span>
                        <span className="font-semibold text-[#1E293B] text-right">
                          {job.experience}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#475569]">{isTa ? "பணி இடம்:" : "Location:"}</span>
                        <span className="font-semibold text-[#1E293B] text-right">
                          {job.location}
                        </span>
                      </div>
                    </div>

                    {job.description && (
                      <p className="text-xs text-[#475569] leading-relaxed">
                        {job.description}
                      </p>
                    )}
                  </div>

                  {/* Direct Apply Contact */}
                  <div className="pt-6 border-t border-[#E2E8F0] mt-6 space-y-2">
                    {job.contactMobile ? (
                      <a
                        href={`tel:${job.contactMobile.replace(/\s+/g, "")}`}
                        className="min-h-[42px] w-full inline-flex items-center justify-center gap-2 bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold py-3 px-4 rounded-xl shadow-xs transition-colors"
                      >
                        <PhoneCall className="w-4 h-4 text-[#FACC15]" />
                        <span>
                          {isTa ? "விண்ணப்பிக்க அழைக்க" : "Call to Apply"} ({job.contactMobile})
                        </span>
                      </a>
                    ) : job.contactEmail ? (
                      <a
                        href={`mailto:${job.contactEmail}`}
                        className="min-h-[42px] w-full inline-flex items-center justify-center gap-2 bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold py-3 px-4 rounded-xl shadow-xs transition-colors"
                      >
                        <Mail className="w-4 h-4 text-[#FACC15]" />
                        <span>{job.contactEmail}</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Post Job Modal */}
        {showPostModal && (
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#E2E8F0] my-auto">
              <div className="flex items-center justify-between px-6 py-4 bg-[#14532D] text-white shrink-0">
                <h3 className="font-black text-base">
                  {isTa ? "புதிய வேலைவாய்ப்பு பதிவேற்றம்" : "Post a Job Opening"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  aria-label="Close post job modal"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form
                onSubmit={(e) => void handlePostJob(e)}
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
                      பணிப் பெயர் (Tamil Title) *
                    </label>
                    <input
                      type="text"
                      required
                      value={jobForm.titleTa}
                      onChange={(e) => setJobForm({ ...jobForm, titleTa: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="கணக்காளர் (Accountant)"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      English Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={jobForm.titleEn}
                      onChange={(e) => setJobForm({ ...jobForm, titleEn: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="Senior Accountant"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      நிறுவனம் (Company) *
                    </label>
                    <input
                      type="text"
                      required
                      value={jobForm.company}
                      onChange={(e) => setJobForm({ ...jobForm, company: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      பணி வகை (Job Type) *
                    </label>
                    <select
                      value={jobForm.jobType}
                      onChange={(e) =>
                        setJobForm({ ...jobForm, jobType: e.target.value as ApiJobType })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white"
                    >
                      {(Object.keys(JOB_TYPE_META) as ApiJobType[]).map((jt) => (
                        <option key={jt} value={jt}>
                          {JOB_TYPE_META[jt].ta} ({JOB_TYPE_META[jt].en})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      மாவட்டம் (District) *
                    </label>
                    <select
                      value={jobForm.district}
                      onChange={(e) => setJobForm({ ...jobForm, district: e.target.value })}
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
                      பணி இடம் (Location) *
                    </label>
                    <input
                      type="text"
                      required
                      value={jobForm.location}
                      onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="பல்லடம், திருப்பூர்"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      சம்பளம் (Salary Range)
                    </label>
                    <input
                      type="text"
                      value={jobForm.salaryRange}
                      onChange={(e) =>
                        setJobForm({ ...jobForm, salaryRange: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="₹25,000 - ₹35,000 / மாதம்"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      அனுபவம் (Experience)
                    </label>
                    <input
                      type="text"
                      value={jobForm.experience}
                      onChange={(e) =>
                        setJobForm({ ...jobForm, experience: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="1-3 ஆண்டுகள்"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      தொடர்பு கைபேசி (10-digit Mobile)
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={jobForm.contactPhone}
                      onChange={(e) =>
                        setJobForm({
                          ...jobForm,
                          contactPhone: e.target.value.replace(/\D/g, ""),
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="9876543210"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1E293B] mb-1">
                      மின்னஞ்சல் (Email)
                    </label>
                    <input
                      type="email"
                      value={jobForm.contactEmail}
                      onChange={(e) =>
                        setJobForm({ ...jobForm, contactEmail: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                      placeholder="hr@company.in"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#1E293B] mb-1">
                    பணி விவரம் (Job Description)
                  </label>
                  <textarea
                    rows={3}
                    value={jobForm.description}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]"
                  />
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
                    <span>{isTa ? "வேலைவாய்ப்பை வெளியிடு" : "Publish Opening"}</span>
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
