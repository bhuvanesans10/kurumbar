"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Printer,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  BiodataHeaderConfig,
  DEFAULT_BIODATA_HEADER,
  MatrimonyBiodataProfile,
  OFFICIAL_BIODATA_LOGO_URL,
  SOUTH_INDIAN_HOUSES,
  buildBiodataRows,
  downloadBiodataPdf,
  downloadBiodataPng,
  formatTamilShortDate,
  loadSavedBiodataHeader,
  printBiodataA4,
  saveBiodataHeader,
} from "@/lib/matrimonyBiodata";

interface MatrimonyBiodataSheetProps {
  profile: MatrimonyBiodataProfile;
  lang?: "ta" | "en";
  showActions?: boolean;
  showUploadedHoroscope?: boolean;
  onRequestHoroscopeUpload?: () => void;
}

function SouthIndianChartBox({
  title,
  houses,
}: {
  title: string;
  houses: string[] | null;
}) {
  const getCellText = (row: number, col: number): string => {
    const house = SOUTH_INDIAN_HOUSES.find(
      (h) => h.gridRow === row && h.gridCol === col,
    );
    if (!house) return "";
    return (houses?.[house.index] || "").trim();
  };

  return (
    <div
      className="relative bg-white/95"
      style={{
        width: "224px",
        height: "224px",
        border: "2.5px solid #5B6AD0",
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gridTemplateRows: "repeat(4, 1fr)",
      }}
    >
      {/* Row 0 */}
      {[0, 1, 2, 3].map((col) => (
        <div
          key={`r0-c${col}`}
          className="flex items-center justify-center text-center p-1 text-[10px] font-bold text-[#1E293B] leading-tight break-words"
          style={{ border: "1px solid #6B78D8" }}
        >
          {getCellText(0, col)}
        </div>
      ))}

      {/* Row 1 Left */}
      <div
        className="flex items-center justify-center text-center p-1 text-[10px] font-bold text-[#1E293B] leading-tight break-words"
        style={{ border: "1px solid #6B78D8" }}
      >
        {getCellText(1, 0)}
      </div>

      {/* Center 2x2 Merged Box */}
      <div
        className="flex items-center justify-center text-center font-extrabold text-[15px] text-[#14532D] bg-white/75"
        style={{
          gridColumn: "2 / span 2",
          gridRow: "2 / span 2",
          border: "1.5px solid #5B6AD0",
        }}
      >
        {title}
      </div>

      {/* Row 1 Right */}
      <div
        className="flex items-center justify-center text-center p-1 text-[10px] font-bold text-[#1E293B] leading-tight break-words"
        style={{ border: "1px solid #6B78D8" }}
      >
        {getCellText(1, 3)}
      </div>

      {/* Row 2 Left */}
      <div
        className="flex items-center justify-center text-center p-1 text-[10px] font-bold text-[#1E293B] leading-tight break-words"
        style={{ border: "1px solid #6B78D8" }}
      >
        {getCellText(2, 0)}
      </div>

      {/* Row 2 Right */}
      <div
        className="flex items-center justify-center text-center p-1 text-[10px] font-bold text-[#1E293B] leading-tight break-words"
        style={{ border: "1px solid #6B78D8" }}
      >
        {getCellText(2, 3)}
      </div>

      {/* Row 3 */}
      {[0, 1, 2, 3].map((col) => (
        <div
          key={`r3-c${col}`}
          className="flex items-center justify-center text-center p-1 text-[10px] font-bold text-[#1E293B] leading-tight break-words"
          style={{ border: "1px solid #6B78D8" }}
        >
          {getCellText(3, col)}
        </div>
      ))}
    </div>
  );
}

export default function MatrimonyBiodataSheet({
  profile,
  lang = "ta",
  showActions = true,
  showUploadedHoroscope = true,
  onRequestHoroscopeUpload,
}: MatrimonyBiodataSheetProps) {
  const isTa = lang === "ta";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number>(1);
  const [headerConfig, setHeaderConfig] = useState<BiodataHeaderConfig>(() =>
    loadSavedBiodataHeader(),
  );
  const [editingHeader, setEditingHeader] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<"pdf" | "png" | "print" | null>(
    null,
  );
  const [exportError, setExportError] = useState<string>("");

  const BASE_WIDTH = 794;
  const BASE_HEIGHT = 1123;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const available = el.clientWidth;
      if (available > 0) {
        setScale(Math.min(1, available / BASE_WIDTH));
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const rows = buildBiodataRows(profile);
  const isPdfHoroscope = Boolean(
    profile.horoscopeUrl?.startsWith("data:application/pdf"),
  );
  const hasRasiChart = Boolean(
    profile.rasiChart?.some((c) => c.trim().length > 0),
  );
  const hasNavamsamChart = Boolean(
    profile.navamsamChart?.some((c) => c.trim().length > 0),
  );
  const hasChartGrids = hasRasiChart || hasNavamsamChart;

  const fallbackPhoto =
    profile.gender === "FEMALE"
      ? "/images/realistic/bride_priyadarshini.jpg"
      : "/images/realistic/groom_karthikeyan.jpg";
  const displayPhoto = profile.photoUrl || fallbackPhoto;

  const handleHeaderFieldChange = (
    field: keyof BiodataHeaderConfig,
    value: string,
  ) => {
    setHeaderConfig((prev) => {
      const next = { ...prev, [field]: value };
      saveBiodataHeader(next);
      return next;
    });
  };

  const handleResetHeader = () => {
    setHeaderConfig(DEFAULT_BIODATA_HEADER);
    saveBiodataHeader(DEFAULT_BIODATA_HEADER);
  };

  const handleDownloadPdf = async () => {
    setExportError("");
    setIsExporting("pdf");
    try {
      await downloadBiodataPdf(profile, headerConfig);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "PDF பதிவிறக்க முடியவில்லை (Failed to export PDF).",
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadPng = async () => {
    setExportError("");
    setIsExporting("png");
    try {
      await downloadBiodataPng(profile, headerConfig);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "படத்தை பதிவிறக்க முடியவில்லை (Failed to export PNG).",
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handlePrintA4 = async () => {
    setExportError("");
    setIsExporting("print");
    try {
      await printBiodataA4(profile, headerConfig);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "பிரிண்ட் செய்ய முடியவில்லை (Failed to open print dialog).",
      );
    } finally {
      setIsExporting(null);
    }
  };

  const isApprovedUnlocked =
    profile.status === "APPROVED" &&
    profile.hasHoroscope &&
    profile.isPhoneVisible;

  return (
    <div className="space-y-4">
      {/* Action Toolbar */}
      {showActions && (
        <div className="bg-[#FAFAF5] border border-[#E2E8F0] rounded-2xl p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              {isApprovedUnlocked ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#14532D] border border-[#15803D]/25">
                  <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                  <span>
                    {isTa
                      ? "அங்கீகரிக்கப்பட்டது • போன் எண் திறக்கப்பட்டது"
                      : "Approved • Full Phone Unlocked"}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#FEF9C3] text-[#14532D] border border-[#FACC15]">
                  <Lock className="w-3.5 h-3.5 text-[#854D0E]" />
                  <span>
                    {isTa
                      ? "அங்கீகாரம் நிலுவையில் • போன் எண் மறைக்கப்பட்டுள்ளது"
                      : "Pending Approval • Phone Masked"}
                  </span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingHeader((prev) => !prev)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-bold text-[#1E293B] transition-colors cursor-pointer"
              >
                <Settings2 className="w-4 h-4 text-[#15803D]" />
                <span>{isTa ? "தலைப்பு திருத்துக" : "Edit Header"}</span>
              </button>

              <button
                type="button"
                disabled={isExporting !== null}
                onClick={() => void handlePrintA4()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#DCFCE7]/50 border border-[#CBD5E1] text-xs font-bold text-[#14532D] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Printer className="w-4 h-4 text-[#15803D]" />
                <span>
                  {isExporting === "print"
                    ? isTa
                      ? "தயாராகிறது..."
                      : "Preparing..."
                    : isTa
                      ? "A4 பிரிண்ட்"
                      : "Print A4"}
                </span>
              </button>

              <button
                type="button"
                disabled={isExporting !== null}
                onClick={() => void handleDownloadPng()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#DCFCE7]/50 border-2 border-[#15803D] text-xs font-bold text-[#14532D] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4 text-[#15803D]" />
                <span>
                  {isExporting === "png"
                    ? isTa
                      ? "பதிவிறக்குகிறது..."
                      : "Exporting..."
                    : isTa
                      ? "A4 படம் (PNG)"
                      : "Download PNG"}
                </span>
              </button>

              <button
                type="button"
                disabled={isExporting !== null}
                onClick={() => void handleDownloadPdf()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-xs font-bold text-white shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <FileText className="w-4 h-4 text-[#FACC15]" />
                <span>
                  {isExporting === "pdf"
                    ? isTa
                      ? "PDF உருவாகிறது..."
                      : "Generating PDF..."
                    : isTa
                      ? "A4 PDF பதிவிறக்கம்"
                      : "Download A4 PDF"}
                </span>
              </button>
            </div>
          </div>

          {/* Collapsible Header Customizer */}
          {editingHeader && (
            <div className="pt-3 border-t border-[#E2E8F0] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#14532D]">
                  {isTa
                    ? "பிரிண்ட் ஷீட் மேல் தலைப்பை தனிப்பயனாக்குக (Customize A4 Sheet Header)"
                    : "Customize A4 Sheet Header Branding"}
                </p>
                <button
                  type="button"
                  onClick={handleResetHeader}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isTa ? "இயல்புநிலைக்கு மாற்றுக" : "Reset Default"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    மையத்தின் பெயர் (Center Name)
                  </label>
                  <input
                    type="text"
                    value={headerConfig.centerTitleTa}
                    onChange={(e) =>
                      handleHeaderFieldChange("centerTitleTa", e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#1E293B] font-medium focus:border-[#15803D] outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    குலதெய்வ வாழ்த்து (Deity Invocation)
                  </label>
                  <input
                    type="text"
                    value={headerConfig.deityInvocationTa}
                    onChange={(e) =>
                      handleHeaderFieldChange("deityInvocationTa", e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#1E293B] font-medium focus:border-[#15803D] outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    பகுதி / மாநிலம் (Region)
                  </label>
                  <input
                    type="text"
                    value={headerConfig.regionTa}
                    onChange={(e) =>
                      handleHeaderFieldChange("regionTa", e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#1E293B] font-medium focus:border-[#15803D] outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    தொடர்பு எண் (Center Contact No)
                  </label>
                  <input
                    type="text"
                    value={headerConfig.contactNo}
                    onChange={(e) =>
                      handleHeaderFieldChange("contactNo", e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#1E293B] font-medium focus:border-[#15803D] outline-hidden"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    பதிவு கட்டணம் / குறிப்பு (Registration Fee / Tagline)
                  </label>
                  <input
                    type="text"
                    value={headerConfig.feeNoteTa}
                    onChange={(e) =>
                      handleHeaderFieldChange("feeNoteTa", e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#1E293B] font-medium focus:border-[#15803D] outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {exportError && (
            <p className="text-xs font-bold text-red-600">{exportError}</p>
          )}
        </div>
      )}

      {/* Exact A4 Portrait Scaled Preview Container (210:297 ratio) */}
      <div
        ref={containerRef}
        className="w-full flex justify-center overflow-hidden"
      >
        <div
          style={{
            width: `${Math.round(BASE_WIDTH * scale)}px`,
            height: `${Math.round(BASE_HEIGHT * scale)}px`,
            position: "relative",
          }}
          className="shadow-xl border border-[#CBD5E1] bg-white rounded-sm overflow-hidden"
        >
          <div
            style={{
              width: `${BASE_WIDTH}px`,
              height: `${BASE_HEIGHT}px`,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
            className="relative bg-white text-[#111827] select-text overflow-hidden"
          >
            {/* Outer subtle print frame */}
            <div className="absolute inset-3 border border-[#E2E8F0] pointer-events-none" />

            {/* Subtle Center Official Kurumbar Medallion Watermark inside Pad */}
            <div className="absolute inset-x-0 top-[205px] bottom-[250px] flex items-center justify-center pointer-events-none overflow-hidden">
              <img
                src={OFFICIAL_BIODATA_LOGO_URL}
                alt=""
                aria-hidden="true"
                className="w-[520px] h-[520px] object-contain opacity-[0.10]"
              />
            </div>

            {/* Sheet Inner Content */}
            <div className="relative z-10 h-full flex flex-col justify-between px-9 pt-6 pb-5">
              <div>
                {/* Top Header Strip */}
                <div className="grid grid-cols-12 items-center gap-2 pb-3 border-b border-[#CBD5E1]">
                  {/* Left Official Logo */}
                  <div className="col-span-2 flex justify-center">
                    <img
                      src={OFFICIAL_BIODATA_LOGO_URL}
                      alt="Kurumbar Official Emblem"
                      className="w-[112px] h-[112px] object-contain"
                    />
                  </div>

                  {/* Center Traditional Tamil Banner */}
                  <div className="col-span-8 text-center space-y-1">
                    <h2
                      className="text-[22px] font-black tracking-tight leading-snug text-[#D97706]"
                      style={{
                        textShadow:
                          "0.8px 0.8px 0 #4A2C00, -0.5px -0.5px 0 #4A2C00",
                      }}
                    >
                      {headerConfig.centerTitleTa}
                    </h2>
                    <p
                      className="text-[19px] font-extrabold leading-snug text-[#B91C1C]"
                      style={{
                        textShadow: "0.6px 0.6px 0 #2E0808",
                      }}
                    >
                      {headerConfig.deityInvocationTa}
                    </p>
                    <p className="text-[15px] font-extrabold text-[#B45309]">
                      {headerConfig.regionTa}
                    </p>
                    <p className="text-[15px] font-extrabold">
                      <span className="text-[#991B1B]">Contact No : </span>
                      <span className="text-[#111827] tracking-wide">
                        {headerConfig.contactNo}
                      </span>
                    </p>
                    <p className="text-[13px] font-extrabold text-[#0F766E]">
                      {headerConfig.feeNoteTa}
                    </p>
                  </div>

                  {/* Right Official Logo */}
                  <div className="col-span-2 flex justify-center">
                    <img
                      src={OFFICIAL_BIODATA_LOGO_URL}
                      alt="Kurumbar Official Emblem"
                      className="w-[112px] h-[112px] object-contain"
                    />
                  </div>
                </div>

                {/* Top Meta Row */}
                <div className="flex items-center justify-between text-[13px] font-extrabold py-2.5 px-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[#111827]">பதிவு எண் :</span>
                    <span className="text-[#991B1B] font-mono">
                      {profile.profileId}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#111827]">தோஷம் :</span>
                    <span className="text-[#991B1B]">
                      {profile.dosham || "இல்லை"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#991B1B]">தேதி :</span>
                    <span className="text-[#111827]">
                      {formatTamilShortDate(profile.horoscopeDate)}
                    </span>
                  </div>
                </div>

                {/* Main 2-Column Body: 16 Left Fields + Right Portrait Photo */}
                <div className="grid grid-cols-12 gap-4 pt-1 items-start">
                  {/* Left Fields (~63%) */}
                  <div className="col-span-8 space-y-[6px] pr-1">
                    {rows.map((row) => (
                      <div
                        key={row.label}
                        className="grid grid-cols-12 text-[12.5px] leading-[1.35] items-baseline"
                      >
                        <span className="col-span-5 font-extrabold text-[#111827] pr-1">
                          {row.label}
                        </span>
                        <span className="col-span-1 font-extrabold text-[#111827] text-center">
                          :
                        </span>
                        <div className="col-span-6 font-bold text-[#991B1B] break-words">
                          {row.isPhoneRow ? (
                            <span className="inline-flex flex-wrap items-center gap-1.5">
                              <span
                                className={
                                  isApprovedUnlocked
                                    ? "text-[#14532D] font-mono font-extrabold"
                                    : "text-[#991B1B] font-mono font-extrabold"
                                }
                              >
                                {row.value}
                              </span>
                              {isApprovedUnlocked ? (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#DCFCE7] text-[#14532D]">
                                  <CheckCircle2 className="w-3 h-3 text-[#15803D]" />
                                  அங்கீகரிக்கப்பட்டது
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FEF9C3] text-[#854D0E]">
                                  <Lock className="w-2.5 h-2.5" />
                                  அங்கீகாரத்திற்கு பின்
                                </span>
                              )}
                            </span>
                          ) : (
                            row.value
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Right Portrait Photo & Verification Stamp (~37%) */}
                  <div className="col-span-4 flex flex-col items-center pt-1">
                    <div className="w-full aspect-[3/4] bg-[#F8FAFC] border-2 border-[#CBD5E1] shadow-xs overflow-hidden">
                      <img
                        src={displayPhoto}
                        alt={profile.nameEn || profile.nameTa}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div
                      className={`mt-2.5 w-full px-2 py-1.5 text-center text-[10px] font-extrabold border ${
                        isApprovedUnlocked
                          ? "bg-[#DCFCE7] text-[#14532D] border-[#15803D]/40"
                          : "bg-[#FEF9C3] text-[#854D0E] border-[#CA8A04]/40"
                      }`}
                    >
                      {isApprovedUnlocked ? (
                        <span className="inline-flex items-center justify-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                          <span>அங்கீகரிக்கப்பட்ட ஜாதகம்</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center gap-1">
                          <Clock className="w-3 h-3 text-[#854D0E] shrink-0" />
                          <span>சரிபார்ப்பில் உள்ளது</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Horoscope Section: User-Uploaded Jathagam or Legacy Kattam Grids */}
              <div className="pt-4">
                {hasChartGrids ? (
                  <div className="flex items-center justify-around gap-6 px-4">
                    <SouthIndianChartBox title="ராசி" houses={profile.rasiChart} />
                    <SouthIndianChartBox
                      title="நவாம்சம்"
                      houses={profile.navamsamChart}
                    />
                  </div>
                ) : profile.hasHoroscope && profile.horoscopeUrl ? (
                  <div className="border-2 border-[#CBD5E1] rounded-lg bg-white/95 p-3">
                    <div className="text-center text-[11px] font-extrabold text-[#14532D] mb-2">
                      பதிவேற்றிய ஜாதகம் (Uploaded Jathagam)
                      {profile.horoscopeFileName ? ` • ${profile.horoscopeFileName}` : ""}
                    </div>
                    {isPdfHoroscope ? (
                      <div className="h-[190px] flex flex-col items-center justify-center gap-2 bg-[#FAFAF5] border border-[#E2E8F0] rounded text-xs font-bold text-[#14532D]">
                        <FileText className="w-8 h-8 text-[#15803D]" />
                        <span>
                          PDF ஜாதக ஆவணம் இணைக்கப்பட்டுள்ளது ({profile.horoscopeFileName || "horoscope.pdf"})
                        </span>
                      </div>
                    ) : (
                      <div className="h-[220px] flex items-center justify-center overflow-hidden bg-white">
                        <img
                          src={profile.horoscopeUrl}
                          alt="Uploaded Jathagam"
                          className="max-h-[216px] w-auto object-contain"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="border border-dashed border-[#CBD5E1] rounded-lg bg-[#FAFAF5] p-6 text-center text-xs font-bold text-[#64748B]">
                    ஜாதகம் பதிவேற்றப்படவில்லை (No Jathagam Uploaded)
                  </div>
                )}
                <p className="text-center text-[10px] font-semibold text-[#64748B] mt-3">
                  {headerConfig.centerTitleTa} • {headerConfig.contactNo} •
                  www.kurumbar.org
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Uploaded Horoscope Document Panel */}
      {showUploadedHoroscope && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-xs font-extrabold text-[#14532D]">
                  {isTa
                    ? "பதிவேற்றிய ஜாதக ஆவணம் (Uploaded Horoscope)"
                    : "Uploaded Horoscope Document"}
                </h5>
                <p className="text-[11px] text-[#475569]">
                  {isTa ? "ஜாதகத் தேதி:" : "Horoscope Date:"}{" "}
                  <strong className="text-[#14532D]">
                    {formatTamilShortDate(profile.horoscopeDate)}
                  </strong>
                  {profile.horoscopeFileName
                    ? ` • ${profile.horoscopeFileName}`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {profile.hasHoroscope && profile.horoscopeUrl && (
                <a
                  href={profile.horoscopeUrl}
                  download={
                    profile.horoscopeFileName ||
                    `${profile.profileId}_horoscope.${isPdfHoroscope ? "pdf" : "jpg"}`
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAFAF5] hover:bg-[#DCFCE7] border border-[#CBD5E1] text-xs font-bold text-[#14532D] transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>{isTa ? "ஜாதகம் பதிவிறக்கம்" : "Download File"}</span>
                </a>
              )}
              {onRequestHoroscopeUpload && (
                <button
                  type="button"
                  onClick={onRequestHoroscopeUpload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#14532D] text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#FACC15]" />
                  <span>
                    {profile.hasHoroscope
                      ? isTa
                        ? "ஜாதகம் மாற்றுக"
                        : "Replace Horoscope"
                      : isTa
                        ? "ஜாதகம் பதிவேற்றம்"
                        : "Upload Horoscope"}
                  </span>
                </button>
              )}
            </div>
          </div>

          {profile.hasHoroscope && profile.horoscopeUrl ? (
            isPdfHoroscope ? (
              <div className="p-4 rounded-xl bg-[#FAFAF5] border border-[#E2E8F0] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-[#1E293B]">
                  <FileText className="w-6 h-6 text-[#15803D]" />
                  <div>
                    <p className="font-bold text-[#14532D]">
                      {profile.horoscopeFileName || "horoscope.pdf"}
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      PDF ஜாதக ஆவணம் பதிவேற்றப்பட்டுள்ளது
                    </p>
                  </div>
                </div>
                <a
                  href={profile.horoscopeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
                >
                  <span>திறக்க (Open)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <div className="rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#FAFAF5] max-h-64 flex items-center justify-center">
                <img
                  src={profile.horoscopeUrl}
                  alt="Uploaded Horoscope"
                  className="max-h-64 w-auto object-contain"
                />
              </div>
            )
          ) : (
            <div className="p-4 rounded-xl bg-[#FEF9C3] border border-[#FACC15] text-xs text-[#1E293B]">
              <p className="font-bold text-[#14532D]">
                {isTa
                  ? "ஜாதகம் இன்னும் பதிவேற்றப்படவில்லை (Horoscope Not Uploaded Yet)"
                  : "Horoscope Not Uploaded Yet"}
              </p>
              <p className="text-[11px] text-[#475569] mt-0.5">
                {isTa
                  ? "நிர்வாக அங்கீகாரம் பெற்று போன் எண் வெளியிட ஜாதகத்தை பதிவேற்றம் செய்வது அவசியம்."
                  : "Uploading your horoscope is mandatory before Admin can approve and reveal your contact number."}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
