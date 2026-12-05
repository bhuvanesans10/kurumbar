"use client";

import { useState, useMemo } from "react";
import {
  KURUMBAR_84_KULAMS,
  KULAM_KULADEIVAM_RECORDS,
  getUniqueKulamDistricts,
  getUniqueKulamFamilies,
  KulamDeityRecord,
} from "@/data/kulamData";
import {
  Search,
  MapPin,
  Sparkles,
  Landmark,
  Users,
  Filter,
  LayoutGrid,
  Table2,
  Layers,
  X,
  ChevronRight,
  BookOpen,
  RotateCcw,
} from "lucide-react";

interface KulamDirectorySectionProps {
  lang: "ta" | "en";
}

type ActiveTab = "directory" | "kulams84";
type ViewMode = "cards" | "grouped" | "table";

export default function KulamDirectorySection({
  lang,
}: KulamDirectorySectionProps) {
  const isTa = lang === "ta";

  const [activeTab, setActiveTab] = useState<ActiveTab>("directory");
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("ALL");
  const [selectedFamily, setSelectedFamily] = useState<string>("ALL");
  const [showAllRows, setShowAllRows] = useState<boolean>(false);
  const [kulam84Search, setKulam84Search] = useState<string>("");
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);

  const districts = useMemo(() => getUniqueKulamDistricts(), []);
  const families = useMemo(() => getUniqueKulamFamilies(), []);
  const topDistricts = useMemo(() => districts.slice(0, 10), [districts]);

  const uniqueDeitiesCount = useMemo(
    () => new Set(KULAM_KULADEIVAM_RECORDS.map((r) => r.kuladeivamTa)).size,
    [],
  );

  // Filter 166 Kulam-Kuladeivam-Oor records
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return KULAM_KULADEIVAM_RECORDS.filter((r) => {
      if (selectedDistrict !== "ALL" && r.districtTa !== selectedDistrict) {
        return false;
      }
      if (selectedFamily !== "ALL" && r.kulamFamilyTa !== selectedFamily) {
        return false;
      }
      if (!q) return true;
      return (
        r.kulamTa.toLowerCase().includes(q) ||
        r.kulamFamilyTa.toLowerCase().includes(q) ||
        r.kuladeivamTa.toLowerCase().includes(q) ||
        r.oorTa.toLowerCase().includes(q) ||
        r.districtTa.toLowerCase().includes(q) ||
        r.districtEn.toLowerCase().includes(q) ||
        r.slNo.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedDistrict, selectedFamily]);

  // Group filtered records by Kulam family for "Grouped View"
  const groupedRecords = useMemo(() => {
    const map = new Map<string, KulamDeityRecord[]>();
    for (const r of filteredRecords) {
      const list = map.get(r.kulamFamilyTa);
      if (list) {
        list.push(r);
      } else {
        map.set(r.kulamFamilyTa, [r]);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [filteredRecords]);

  // Precompute record counts for each of the 84 Kulams
  const kulam84MatchCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const k of KURUMBAR_84_KULAMS) {
      const matched = KULAM_KULADEIVAM_RECORDS.filter(
        (r) =>
          r.kulamTa.includes(k.searchKey) ||
          k.searchKey.includes(r.kulamTa) ||
          r.kulamFamilyTa.includes(k.searchKey),
      ).length;
      counts.set(k.id, matched);
    }
    return counts;
  }, []);

  // Filter 84 Kulam Types
  const filtered84Kulams = useMemo(() => {
    const q = kulam84Search.trim().toLowerCase();
    if (!q) return KURUMBAR_84_KULAMS;
    return KURUMBAR_84_KULAMS.filter(
      (k) =>
        k.nameTa.toLowerCase().includes(q) ||
        k.nameEn.toLowerCase().includes(q) ||
        String(k.id) === q,
    );
  }, [kulam84Search]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedDistrict !== "ALL" ||
    selectedFamily !== "ALL";

  const visibleRecords =
    showAllRows || hasActiveFilters
      ? filteredRecords
      : filteredRecords.slice(0, 18);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedDistrict("ALL");
    setSelectedFamily("ALL");
    setShowAllRows(false);
  };

  const openKulamInDirectory = (searchKey: string) => {
    setSelectedDistrict("ALL");
    setSelectedFamily("ALL");
    setSearchQuery(searchKey);
    setShowAllRows(true);
    setActiveTab("directory");
    setViewMode("cards");
  };

  return (
    <section
      id="kulam"
      className="py-16 lg:py-24 bg-[#FAFAF5] border-b border-[#E2E8F0]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 bg-[#DCFCE7] text-[#14532D] text-xs font-bold px-3.5 py-1.5 rounded-full mb-3 border border-[#15803D]/20">
            <Landmark className="w-4 h-4 text-[#15803D]" />
            <span>
              {isTa
                ? "குலமும் குலதெய்வமும் • பாரம்பரிய பதிவேடு"
                : "Kulam & Kuladeivam • Heritage Directory"}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-[#14532D] tracking-tight">
            {isTa
              ? "குறும்பர் குலங்கள், குலதெய்வம் & ஊர் விவரங்கள்"
              : "Kurumbar Kulams, Kuladeivam & Sacred Villages"}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] mt-3 leading-relaxed">
            {isTa
              ? "உங்கள் குலத்தின் பெயர், குலதெய்வம் சாமி பெயர், குலதெய்வ ஊர் மற்றும் மாவட்டத்தை எளிதாகத் தேடி அறிந்துகொள்ளுங்கள். குறும்பர் சமுதாயத்தின் 84 குல வகைகளும் 166 குலதெய்வத் திருத்தல விவரங்களும் இங்கு தொகுக்கப்பட்டுள்ளன."
              : "Easily explore all 84 traditional Kurumbar clans (Kulams) along with 166 verified Kuladeivam deity names, temple villages (Oor), and districts."}
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-[#14532D]">84</div>
              <div className="text-xs font-bold text-[#475569]">
                {isTa ? "குல வகைகள்" : "Kulam Types"}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#FEF9C3] text-[#854D0E] flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-[#14532D]">
                {KULAM_KULADEIVAM_RECORDS.length}
              </div>
              <div className="text-xs font-bold text-[#475569]">
                {isTa ? "குலதெய்வப் பதிவுகள்" : "Kuladeivam Records"}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-[#14532D]">
                {districts.length}
              </div>
              <div className="text-xs font-bold text-[#475569]">
                {isTa ? "மாவட்டங்கள் & பகுதிகள்" : "Districts & Regions"}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#FEF9C3] text-[#854D0E] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-[#14532D]">
                {uniqueDeitiesCount}
              </div>
              <div className="text-xs font-bold text-[#475569]">
                {isTa ? "குலதெய்வ சாமிகள்" : "Sacred Deities"}
              </div>
            </div>
          </div>
        </div>

        {/* Main Tab Switcher */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
          <button
            type="button"
            onClick={() => setActiveTab("directory")}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeTab === "directory"
                ? "bg-[#14532D] text-white shadow-lg ring-2 ring-[#FACC15]"
                : "bg-white text-[#1E293B] border border-[#E2E8F0] hover:border-[#15803D]"
            }`}
          >
            <Landmark className="w-4 h-4 text-[#FACC15]" />
            <span>
              {isTa
                ? `குலமும் குலதெய்வமும் (${KULAM_KULADEIVAM_RECORDS.length})`
                : `Kulam, Deity & Oor Directory (${KULAM_KULADEIVAM_RECORDS.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("kulams84")}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeTab === "kulams84"
                ? "bg-[#14532D] text-white shadow-lg ring-2 ring-[#FACC15]"
                : "bg-white text-[#1E293B] border border-[#E2E8F0] hover:border-[#15803D]"
            }`}
          >
            <BookOpen className="w-4 h-4 text-[#FACC15]" />
            <span>
              {isTa
                ? "84 குல வகைகள் (குறும்பர் குலங்கள்)"
                : "All 84 Traditional Kulams"}
            </span>
          </button>
        </div>

        {/* ================================================================ */}
        {/* TAB 1: KULAM, KULADEIVAM & OOR DIRECTORY                         */}
        {/* ================================================================ */}
        {activeTab === "directory" && (
          <div className="space-y-6">
            {/* Search & Filter Control Card */}
            <div className="bg-white rounded-3xl p-4 sm:p-6 border border-[#E2E8F0] shadow-xs space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                {/* Live Search */}
                <div className="lg:col-span-5 relative">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isTa
                        ? "குலம், குலதெய்வம், ஊர், மாவட்டம் தேடுக (எ.கா: வெள்ளி, வீரபத்திரசாமி, பூச்சியூர்)..."
                        : "Search Kulam, Deity, Village (Oor) or District..."
                    }
                    className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] focus:ring-2 focus:ring-[#DCFCE7] outline-hidden text-sm font-medium text-[#1E293B]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#14532D] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Kulam Family Filter */}
                <div className="lg:col-span-4">
                  <select
                    value={selectedFamily}
                    onChange={(e) => setSelectedFamily(e.target.value)}
                    aria-label={isTa ? "குலம் தேர்வு" : "Filter by Kulam"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] outline-hidden text-sm font-semibold text-[#1E293B] bg-white"
                  >
                    <option value="ALL">
                      {isTa
                        ? `அனைத்து குலங்களும் (${families.length} தொகுதிகள்)`
                        : `All Kulam Groups (${families.length})`}
                    </option>
                    {families.map((f) => (
                      <option key={f.familyTa} value={f.familyTa}>
                        {f.familyTa} ({f.count})
                      </option>
                    ))}
                  </select>
                </div>

                {/* District Filter */}
                <div className="lg:col-span-3">
                  <select
                    value={selectedDistrict}
                    onChange={(e) => setSelectedDistrict(e.target.value)}
                    aria-label={isTa ? "மாவட்டம் தேர்வு" : "Filter by District"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] outline-hidden text-sm font-semibold text-[#1E293B] bg-white"
                  >
                    <option value="ALL">
                      {isTa
                        ? `அனைத்து மாவட்டங்களும் (${districts.length})`
                        : `All Districts (${districts.length})`}
                    </option>
                    {districts.map((d) => (
                      <option key={d.ta} value={d.ta}>
                        {d.ta} ({d.en}) — {d.count}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quick District Filter Chips */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#475569] shrink-0">
                  <Filter className="w-3.5 h-3.5 text-[#15803D]" />
                  {isTa ? "மாவட்டம்:" : "District:"}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedDistrict("ALL")}
                  className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer ${
                    selectedDistrict === "ALL"
                      ? "bg-[#15803D] text-white shadow-xs"
                      : "bg-[#F1F5F9] text-[#475569] hover:bg-[#DCFCE7] hover:text-[#14532D]"
                  }`}
                >
                  {isTa ? "அனைத்தும்" : "All"}
                </button>
                {topDistricts.map((d) => (
                  <button
                    key={d.ta}
                    type="button"
                    onClick={() =>
                      setSelectedDistrict(
                        selectedDistrict === d.ta ? "ALL" : d.ta,
                      )
                    }
                    className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer ${
                      selectedDistrict === d.ta
                        ? "bg-[#15803D] text-white shadow-xs"
                        : "bg-[#F1F5F9] text-[#475569] hover:bg-[#DCFCE7] hover:text-[#14532D]"
                    }`}
                  >
                    {d.ta} ({d.count})
                  </button>
                ))}
              </div>

              {/* Result Count + View Mode Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F1F5F9]">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold text-[#14532D]">
                    {isTa
                      ? `${filteredRecords.length} குலதெய்வப் பதிவுகள் கண்டறியப்பட்டன`
                      : `Showing ${filteredRecords.length} Kuladeivam records`}
                  </span>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#DC2626] bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isTa ? "வடிகட்டலை நீக்கு" : "Reset Filters"}</span>
                    </button>
                  )}
                </div>

                {/* 3 Easy View Modes */}
                <div className="inline-flex items-center bg-[#F1F5F9] p-1 rounded-xl border border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => setViewMode("cards")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      viewMode === "cards"
                        ? "bg-white text-[#14532D] shadow-xs"
                        : "text-[#475569] hover:text-[#14532D]"
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>{isTa ? "அட்டைகள்" : "Cards"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("grouped")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      viewMode === "grouped"
                        ? "bg-white text-[#14532D] shadow-xs"
                        : "text-[#475569] hover:text-[#14532D]"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{isTa ? "குலம் வாரியாக" : "By Kulam"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      viewMode === "table"
                        ? "bg-white text-[#14532D] shadow-xs"
                        : "text-[#475569] hover:text-[#14532D]"
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    <span>{isTa ? "அட்டவணை" : "Table"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Empty State */}
            {filteredRecords.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-[#E2E8F0]">
                <Landmark className="w-10 h-10 text-[#94A3B8] mx-auto mb-3" />
                <h3 className="text-lg font-bold text-[#14532D]">
                  {isTa
                    ? "பொருந்தும் குலதெய்வப் பதிவுகள் இல்லை"
                    : "No matching records found"}
                </h3>
                <p className="text-sm text-[#475569] mt-1">
                  {isTa
                    ? "வேறு குலம், ஊர் அல்லது மாவட்டப் பெயரை உள்ளிட்டு முயற்சிக்கவும்."
                    : "Try a different Kulam, deity, village, or district name."}
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 px-5 py-2.5 rounded-xl bg-[#15803D] text-white text-xs font-bold cursor-pointer hover:bg-[#14532D]"
                >
                  {isTa ? "அனைத்துப் பதிவுகளையும் காண்க" : "Show All Records"}
                </button>
              </div>
            ) : (
              <>
                {/* VIEW MODE 1: EASY-TO-UNDERSTAND CARDS */}
                {viewMode === "cards" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {visibleRecords.map((rec) => (
                        <article
                          key={rec.id}
                          className="bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#15803D]/50 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between gap-3.5"
                        >
                          {/* Top Row: Serial + Kulam Pill + District */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-lg bg-[#14532D] text-[#FACC15] text-xs font-black">
                                #{rec.slNo}
                              </span>
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                                  {isTa ? "குலம் (Kulam)" : "Kulam"}
                                </div>
                                <div className="text-sm font-black text-[#14532D]">
                                  {rec.kulamTa} குலம்
                                </div>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#14532D] text-[11px] font-bold shrink-0">
                              <MapPin className="w-3 h-3 text-[#15803D]" />
                              {rec.districtTa}
                            </span>
                          </div>

                          {/* Kuladeivam Deity Highlight Box */}
                          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#92400E] mb-0.5 flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-[#D97706]" />
                              <span>
                                {isTa
                                  ? "குலதெய்வம் சாமி பெயர்"
                                  : "Kuladeivam (Clan Deity)"}
                              </span>
                            </div>
                            <div className="text-base font-black text-[#14532D] leading-snug">
                              {rec.kuladeivamTa}
                            </div>
                          </div>

                          {/* Oor (Village / Temple Town) + District Detail */}
                          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[#F1F5F9]">
                            <div className="bg-[#F8FAFC] rounded-xl p-2.5 border border-[#E2E8F0]/70">
                              <div className="text-[10px] font-bold text-[#64748B] mb-0.5">
                                {isTa ? "குலதெய்வ ஊர்" : "Temple Oor / Town"}
                              </div>
                              <div className="font-extrabold text-[#1E293B] leading-snug">
                                {rec.oorTa}
                              </div>
                            </div>
                            <div className="bg-[#F8FAFC] rounded-xl p-2.5 border border-[#E2E8F0]/70">
                              <div className="text-[10px] font-bold text-[#64748B] mb-0.5">
                                {isTa ? "மாவட்டம்" : "District"}
                              </div>
                              <div className="font-extrabold text-[#1E293B] leading-snug">
                                {rec.districtTa}
                                <span className="block text-[10px] font-medium text-[#64748B]">
                                  {rec.districtEn}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Filter to same Kulam quick link */}
                          {selectedFamily === "ALL" && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedFamily(rec.kulamFamilyTa);
                                setShowAllRows(true);
                              }}
                              className="w-full inline-flex items-center justify-between text-[11px] font-bold text-[#15803D] hover:text-[#14532D] bg-[#F0FDF4] hover:bg-[#DCFCE7] px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                            >
                              <span className="truncate">
                                {isTa
                                  ? `${rec.kulamTa} குலத்தின் அனைத்து ஊர்களையும் காண்க`
                                  : `See all temples for ${rec.kulamTa} Kulam`}
                              </span>
                              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          )}
                        </article>
                      ))}
                    </div>

                    {/* Show All / Collapse Toggle */}
                    {!hasActiveFilters && filteredRecords.length > 18 && (
                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => setShowAllRows(!showAllRows)}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#15803D] hover:bg-[#14532D] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
                        >
                          <span>
                            {showAllRows
                              ? isTa
                                ? "சுருக்கமாகக் காட்டு (முதல் 18)"
                                : "Show Less (First 18)"
                              : isTa
                                ? `அனைத்து ${filteredRecords.length} குலதெய்வப் பதிவுகளையும் காண்க`
                                : `View All ${filteredRecords.length} Kuladeivam Records`}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* VIEW MODE 2: GROUPED BY KULAM FAMILY */}
                {viewMode === "grouped" && (
                  <div className="space-y-3">
                    {groupedRecords.map(([familyName, records]) => {
                      const isExpanded =
                        expandedGroup === familyName ||
                        groupedRecords.length <= 4;
                      const uniqueDeities = Array.from(
                        new Set(records.map((r) => r.kuladeivamTa)),
                      );
                      const uniqueDistricts = Array.from(
                        new Set(records.map((r) => r.districtTa)),
                      );

                      return (
                        <div
                          key={familyName}
                          className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedGroup(
                                isExpanded && groupedRecords.length > 4
                                  ? null
                                  : familyName,
                              )
                            }
                            className="w-full p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[#FAFAF5] transition-colors cursor-pointer"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <span className="text-base sm:text-lg font-black text-[#14532D]">
                                  {familyName}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-extrabold">
                                  {records.length}{" "}
                                  {isTa ? "ஊர்கள் / கோவில்கள்" : "Temples"}
                                </span>
                              </div>
                              <p className="text-xs text-[#475569]">
                                <span className="font-bold text-[#92400E]">
                                  {isTa ? "முக்கிய குலதெய்வம்:" : "Deities:"}
                                </span>{" "}
                                {uniqueDeities.slice(0, 3).join(", ")}
                                {uniqueDeities.length > 3
                                  ? ` +${uniqueDeities.length - 3}`
                                  : ""}{" "}
                                •{" "}
                                <span className="font-bold text-[#14532D]">
                                  {isTa ? "மாவட்டங்கள்:" : "Districts:"}
                                </span>{" "}
                                {uniqueDistricts.join(", ")}
                              </p>
                            </div>
                            <span className="text-xs font-bold text-[#15803D] bg-[#F0FDF4] px-3 py-1.5 rounded-xl border border-[#15803D]/20">
                              {isExpanded
                                ? isTa
                                  ? "மறைக்க ▲"
                                  : "Hide ▲"
                                : isTa
                                  ? "விவரம் காண்க ▼"
                                  : "Expand ▼"}
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="border-t border-[#E2E8F0] bg-[#FAFAF5]/70 p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                              {records.map((rec) => (
                                <div
                                  key={rec.id}
                                  className="bg-white rounded-xl p-3.5 border border-[#E2E8F0] space-y-1.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-black text-[#15803D]">
                                      #{rec.slNo} • {rec.kulamTa}
                                    </span>
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D]">
                                      {rec.districtTa}
                                    </span>
                                  </div>
                                  <div className="text-sm font-black text-[#14532D]">
                                    🙏 {rec.kuladeivamTa}
                                  </div>
                                  <div className="text-xs font-semibold text-[#475569] flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                                    <span>
                                      {isTa ? "ஊர்:" : "Oor:"} {rec.oorTa} (
                                      {rec.districtTa})
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* VIEW MODE 3: CLASSIC BOOK-STYLE 5-COLUMN TABLE */}
                {viewMode === "table" && (
                  <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#14532D] text-white text-xs uppercase tracking-wider">
                            <th className="py-3.5 px-4 font-extrabold">
                              {isTa ? "வ.எண்" : "Sl.No"}
                            </th>
                            <th className="py-3.5 px-4 font-extrabold">
                              {isTa ? "குலம்" : "Kulam"}
                            </th>
                            <th className="py-3.5 px-4 font-extrabold">
                              {isTa ? "மாவட்டம்" : "District"}
                            </th>
                            <th className="py-3.5 px-4 font-extrabold">
                              {isTa ? "குலதெய்வ ஊர்" : "Kuladeivam Oor"}
                            </th>
                            <th className="py-3.5 px-4 font-extrabold">
                              {isTa
                                ? "குலதெய்வ சாமி பெயர்கள்"
                                : "Kuladeivam Deity Name"}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] text-sm">
                          {filteredRecords.map((rec, i) => (
                            <tr
                              key={rec.id}
                              className={
                                i % 2 === 0
                                  ? "bg-white hover:bg-[#F0FDF4]"
                                  : "bg-[#FAFAF5] hover:bg-[#F0FDF4]"
                              }
                            >
                              <td className="py-3 px-4 font-black text-[#14532D] whitespace-nowrap">
                                {rec.slNo}
                              </td>
                              <td className="py-3 px-4 font-bold text-[#15803D] whitespace-nowrap">
                                {rec.kulamTa}
                              </td>
                              <td className="py-3 px-4 font-semibold text-[#1E293B] whitespace-nowrap">
                                {rec.districtTa}
                                <span className="text-[11px] text-[#64748B] ml-1.5">
                                  ({rec.districtEn})
                                </span>
                              </td>
                              <td className="py-3 px-4 font-bold text-[#1E293B]">
                                {rec.oorTa}
                              </td>
                              <td className="py-3 px-4 font-extrabold text-[#14532D]">
                                {rec.kuladeivamTa}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: ALL 84 TRADITIONAL KURUMBAR KULAM TYPES                   */}
        {/* ================================================================ */}
        {activeTab === "kulams84" && (
          <div className="space-y-6">
            {/* Header & Search for 84 Kulams */}
            <div className="bg-white rounded-3xl p-5 border border-[#E2E8F0] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-[#14532D]">
                  {isTa
                    ? "குறும்பர்களின் 84 குல வகைகள்"
                    : "84 Traditional Kurumbar Kulam Types"}
                </h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  {isTa
                    ? "குலதெய்வம் இணைக்கப்பட்ட குலத்தைத் தொட்டு அதன் கோவில் & ஊர் விவரங்களை உடனடியாகப் பார்க்கலாம்."
                    : "Click any Kulam with linked temple records to view its Kuladeivam deities and villages immediately."}
                </p>
              </div>
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={kulam84Search}
                  onChange={(e) => setKulam84Search(e.target.value)}
                  placeholder={
                    isTa
                      ? "84 குலங்களில் தேடுக (எ.கா: அரச, ஆரிய, சங்கு)..."
                      : "Search among 84 Kulams..."
                  }
                  className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] outline-hidden text-sm font-medium"
                />
                {kulam84Search && (
                  <button
                    type="button"
                    onClick={() => setKulam84Search("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* 84 Kulam Numbered Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {filtered84Kulams.map((k) => {
                const matchCount = kulam84MatchCounts.get(k.id) || 0;
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => {
                      if (matchCount > 0) {
                        openKulamInDirectory(k.searchKey);
                      }
                    }}
                    className={`text-left bg-white rounded-2xl p-3.5 border transition-all flex items-center gap-3 ${
                      matchCount > 0
                        ? "border-[#15803D]/30 hover:border-[#15803D] hover:shadow-md cursor-pointer"
                        : "border-[#E2E8F0] cursor-default"
                    }`}
                  >
                    <span className="w-8 h-8 rounded-xl bg-[#14532D] text-[#FACC15] text-xs font-black flex items-center justify-center shrink-0">
                      {k.id}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-[#14532D] truncate">
                        {k.nameTa}
                      </div>
                      <div className="text-[11px] font-medium text-[#64748B] truncate">
                        {k.nameEn}
                      </div>
                      {matchCount > 0 && (
                        <div className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-[#15803D] bg-[#DCFCE7] px-2 py-0.5 rounded-full">
                          <span>
                            {matchCount}{" "}
                            {isTa ? "குலதெய்வப் பதிவு →" : "deity records →"}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-[#DCFCE7]/60 border border-[#15803D]/20 rounded-2xl p-4 text-center text-xs font-bold text-[#14532D]">
              {isTa
                ? "ஆதாரம்: குறும்பர் சமுதாய பாரம்பரிய ஆவணம் — 84 குல வகைகள் மற்றும் குலமும் குலதெய்வமும் திருத்தலப் பட்டியல்."
                : "Source: Traditional Kurumbar Heritage Directory — 84 Kulam Types & Kulam–Kuladeivam–Village Registry."}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
