"use client";

import { useEffect, useMemo, useState } from "react";
import { Calendar, AlertCircle } from "lucide-react";
import {
  DOB_MONTHS,
  buildIsoDate,
  calculateAgeFromIso,
  formatDobDisplay,
  getDaysInMonth,
  getEligibleBirthYears,
  parseIsoDate,
} from "@/lib/dobUtils";

interface DateOfBirthPickerProps {
  value: string;
  onChange: (isoDate: string) => void;
  lang: "ta" | "en";
  error?: string;
  minAge?: number;
  maxAge?: number;
  labelTa?: string;
  labelEn?: string;
  helperTa?: string;
  helperEn?: string;
  showAgeBadge?: boolean;
}

export default function DateOfBirthPicker({
  value,
  onChange,
  lang,
  error,
  minAge = 18,
  maxAge = 100,
  labelTa,
  labelEn,
  helperTa,
  helperEn,
  showAgeBadge = true,
}: DateOfBirthPickerProps) {
  const isTa = lang === "ta";
  const initialParsed = parseIsoDate(value);

  const [selectedDay, setSelectedDay] = useState<string>(
    initialParsed ? String(initialParsed.day) : "",
  );
  const [selectedMonth, setSelectedMonth] = useState<string>(
    initialParsed ? String(initialParsed.month) : "",
  );
  const [selectedYear, setSelectedYear] = useState<string>(
    initialParsed ? String(initialParsed.year) : "",
  );

  // Sync when parent updates `value` externally (e.g. reset or prefill)
  useEffect(() => {
    const parsed = parseIsoDate(value);
    if (parsed) {
      setSelectedYear(String(parsed.year));
      setSelectedMonth(String(parsed.month));
      setSelectedDay(String(parsed.day));
    } else if (!value) {
      setSelectedYear("");
      setSelectedMonth("");
      setSelectedDay("");
    }
  }, [value]);

  const now = new Date();
  const maxEligibleYear = now.getFullYear() - minAge;
  const currentMonth = now.getMonth() + 1;
  const currentDay = now.getDate();

  const years = useMemo(
    () => getEligibleBirthYears(minAge, maxAge),
    [minAge, maxAge],
  );

  const isCutoffYear =
    selectedYear !== "" && Number(selectedYear) === maxEligibleYear;

  const availableMonths = useMemo(() => {
    if (!isCutoffYear) return DOB_MONTHS;
    return DOB_MONTHS.filter((m) => m.value <= currentMonth);
  }, [isCutoffYear, currentMonth]);

  const maxDays = useMemo(() => {
    const m = selectedMonth ? Number(selectedMonth) : 1;
    const y = selectedYear ? Number(selectedYear) : undefined;
    const monthDays = getDaysInMonth(m, y);
    if (isCutoffYear && Number(selectedMonth) === currentMonth) {
      return Math.min(monthDays, currentDay);
    }
    return monthDays;
  }, [selectedMonth, selectedYear, isCutoffYear, currentMonth, currentDay]);

  const days = useMemo(
    () => Array.from({ length: maxDays }, (_, idx) => idx + 1),
    [maxDays],
  );

  const emitDateChange = (
    nextDay: string,
    nextMonth: string,
    nextYear: string,
  ) => {
    let validMonth = nextMonth;
    let validDay = nextDay;

    const cutoff =
      nextYear !== "" && Number(nextYear) === maxEligibleYear;

    if (cutoff && validMonth && Number(validMonth) > currentMonth) {
      validMonth = String(currentMonth);
    }

    if (validDay && validMonth) {
      let limit = getDaysInMonth(
        Number(validMonth),
        nextYear ? Number(nextYear) : undefined,
      );
      if (cutoff && Number(validMonth) === currentMonth) {
        limit = Math.min(limit, currentDay);
      }
      if (Number(validDay) > limit) {
        validDay = String(limit);
      }
    }

    setSelectedDay(validDay);
    setSelectedMonth(validMonth);
    setSelectedYear(nextYear);

    if (validDay && validMonth && nextYear) {
      onChange(
        buildIsoDate(Number(nextYear), Number(validMonth), Number(validDay)),
      );
    } else if (value) {
      onChange("");
    }
  };

  const completeIso =
    selectedDay && selectedMonth && selectedYear
      ? buildIsoDate(
          Number(selectedYear),
          Number(selectedMonth),
          Number(selectedDay),
        )
      : "";
  const age = completeIso ? calculateAgeFromIso(completeIso) : null;
  const isUnderage = age !== null && age < minAge;

  const selectBaseClass = `w-full min-w-0 px-2.5 py-2.5 rounded-xl border outline-hidden font-semibold text-xs sm:text-sm bg-white transition-colors cursor-pointer ${
    error || isUnderage
      ? "border-red-500 bg-red-50/30 text-[#1E293B]"
      : "border-[#E2E8F0] focus:border-[#15803D] text-[#1E293B]"
  }`;

  const resolvedLabel = isTa
    ? labelTa || "பிறந்த தேதி (Date of Birth) *"
    : labelEn || "Date of Birth (Year / Month / Day) *";

  const resolvedHelper = isTa
    ? helperTa || `ஆண்டு → மாதம் → நாள் என எளிதாகத் தேர்ந்தெடுக்கவும் (குறைந்தது ${minAge} வயது)`
    : helperEn || `Select Year → Month → Day (minimum age ${minAge} years)`;

  return (
    <div>
      <label className="flex items-center justify-between text-xs font-bold text-[#1E293B] uppercase mb-1.5">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
          <span>{resolvedLabel}</span>
        </span>
      </label>

      <div className="grid grid-cols-12 gap-2">
        {/* Year first so month/day limits are enforced immediately */}
        <div className="col-span-4">
          <span className="block text-[10px] font-bold text-[#14532D] mb-1">
            {isTa ? "ஆண்டு (Year)" : "Year"}
          </span>
          <select
            aria-label={isTa ? "ஆண்டு" : "Year"}
            value={selectedYear}
            onChange={(e) =>
              emitDateChange(selectedDay, selectedMonth, e.target.value)
            }
            className={selectBaseClass}
          >
            <option value="">{isTa ? "ஆண்டு" : "YYYY"}</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-5">
          <span className="block text-[10px] font-bold text-[#64748B] mb-1">
            {isTa ? "மாதம் (Month)" : "Month"}
          </span>
          <select
            aria-label={isTa ? "மாதம்" : "Month"}
            value={selectedMonth}
            onChange={(e) =>
              emitDateChange(selectedDay, e.target.value, selectedYear)
            }
            className={selectBaseClass}
          >
            <option value="">{isTa ? "மாதம்" : "Month"}</option>
            {availableMonths.map((m) => (
              <option key={m.value} value={String(m.value)}>
                {isTa ? m.labelTa : m.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-3">
          <span className="block text-[10px] font-bold text-[#64748B] mb-1">
            {isTa ? "நாள் (Day)" : "Day"}
          </span>
          <select
            aria-label={isTa ? "நாள்" : "Day"}
            value={selectedDay}
            onChange={(e) =>
              emitDateChange(e.target.value, selectedMonth, selectedYear)
            }
            className={selectBaseClass}
          >
            <option value="">{isTa ? "நாள்" : "DD"}</option>
            {days.map((d) => (
              <option key={d} value={String(d)}>
                {String(d).padStart(2, "0")}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live Selected Date + Age Confirmation Pill */}
      {completeIso && age !== null && (
        <div
          className={`mt-2 px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-between border ${
            isUnderage
              ? "bg-red-50 border-red-200 text-red-700"
              : "bg-[#F0FDF4] border-[#86EFAC] text-[#14532D]"
          }`}
        >
          <span>
            {isTa ? "தேர்ந்தெடுத்த தேதி:" : "Selected:"}{" "}
            <span className="font-mono">{formatDobDisplay(completeIso)}</span>
          </span>
          {showAgeBadge && (
            <span>
              {isTa ? `வயது: ${age} ஆண்டுகள்` : `Age: ${age} yrs`}
            </span>
          )}
        </div>
      )}

      {!completeIso && !error && (
        <p className="text-[11px] text-[#64748B] mt-1">{resolvedHelper}</p>
      )}

      {error && (
        <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}
