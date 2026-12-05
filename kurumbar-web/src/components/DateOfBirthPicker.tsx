"use client";

import { useMemo, useState } from "react";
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
}

export default function DateOfBirthPicker({
  value,
  onChange,
  lang,
  error,
  minAge = 18,
  maxAge = 100,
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

  const years = useMemo(
    () => getEligibleBirthYears(minAge, maxAge),
    [minAge, maxAge],
  );

  const yearGroups = useMemo(() => {
    const groups: Array<{ label: string; years: number[] }> = [];
    const buckets = new Map<number, number[]>();
    for (const y of years) {
      const decade = Math.floor(y / 10) * 10;
      const list = buckets.get(decade) ?? [];
      list.push(y);
      buckets.set(decade, list);
    }
    for (const list of buckets.values()) {
      const high = list[0];
      const low = list[list.length - 1];
      groups.push({
        label: high === low ? `${high}` : `${low} – ${high}`,
        years: list,
      });
    }
    return groups;
  }, [years]);

  const maxDays = useMemo(() => {
    const m = selectedMonth ? Number(selectedMonth) : 1;
    const y = selectedYear ? Number(selectedYear) : undefined;
    return getDaysInMonth(m, y);
  }, [selectedMonth, selectedYear]);

  const days = useMemo(
    () => Array.from({ length: maxDays }, (_, idx) => idx + 1),
    [maxDays],
  );

  const emitDateChange = (nextDay: string, nextMonth: string, nextYear: string) => {
    let clampedDay = nextDay;
    if (nextDay && nextMonth) {
      const limit = getDaysInMonth(
        Number(nextMonth),
        nextYear ? Number(nextYear) : undefined,
      );
      if (Number(nextDay) > limit) {
        clampedDay = String(limit);
      }
    }

    setSelectedDay(clampedDay);
    setSelectedMonth(nextMonth);
    setSelectedYear(nextYear);

    if (clampedDay && nextMonth && nextYear) {
      onChange(
        buildIsoDate(Number(nextYear), Number(nextMonth), Number(clampedDay)),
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

  return (
    <div>
      <label className="flex items-center justify-between text-xs font-bold text-[#1E293B] uppercase mb-1.5">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
          <span>
            {isTa
              ? "பிறந்த தேதி (Date of Birth) *"
              : "Date of Birth (Day / Month / Year) *"}
          </span>
        </span>
      </label>

      <div className="grid grid-cols-12 gap-2">
        {/* Year First or Easy 3-box Day / Month / Year — standard Indian DD / MM / YYYY order with prominent Year */}
        <div className="col-span-3">
          <span className="block text-[10px] font-bold text-[#64748B] mb-1">
            {isTa ? "நாள் (Day)" : "Day"}
          </span>
          <select
            aria-label={isTa ? "பிறந்த நாள்" : "Birth Day"}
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

        <div className="col-span-5">
          <span className="block text-[10px] font-bold text-[#64748B] mb-1">
            {isTa ? "மாதம் (Month)" : "Month"}
          </span>
          <select
            aria-label={isTa ? "பிறந்த மாதம்" : "Birth Month"}
            value={selectedMonth}
            onChange={(e) =>
              emitDateChange(selectedDay, e.target.value, selectedYear)
            }
            className={selectBaseClass}
          >
            <option value="">{isTa ? "மாதம்" : "Month"}</option>
            {DOB_MONTHS.map((m) => (
              <option key={m.value} value={String(m.value)}>
                {isTa ? m.labelTa : m.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-4">
          <span className="block text-[10px] font-bold text-[#14532D] mb-1">
            {isTa ? "ஆண்டு (Year)" : "Year"}
          </span>
          <select
            aria-label={isTa ? "பிறந்த ஆண்டு" : "Birth Year"}
            value={selectedYear}
            onChange={(e) =>
              emitDateChange(selectedDay, selectedMonth, e.target.value)
            }
            className={selectBaseClass}
          >
            <option value="">{isTa ? "ஆண்டு" : "YYYY"}</option>
            {yearGroups.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.years.map((y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
              </optgroup>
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
          <span>
            {isTa ? `வயது: ${age} ஆண்டுகள்` : `Age: ${age} yrs`}
          </span>
        </div>
      )}

      {!completeIso && !error && (
        <p className="text-[11px] text-[#64748B] mt-1">
          {isTa
            ? "நாள், மாதம், ஆண்டை தனித்தனியாக எளிதாகத் தேர்ந்தெடுக்கவும் (குறைந்தது 18 வயது)"
            : "Pick Day, Month, and Year directly (minimum age 18 years)"}
        </p>
      )}

      {error && (
        <p className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}
