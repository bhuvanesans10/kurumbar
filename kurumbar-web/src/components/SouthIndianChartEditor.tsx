"use client";

import { useState } from "react";
import { Eraser } from "lucide-react";
import {
  GRAHA_SHORTCUTS,
  SOUTH_INDIAN_HOUSES,
  createEmptyChart,
} from "@/lib/matrimonyBiodata";

interface SouthIndianChartEditorProps {
  title: string;
  value: string[];
  onChange: (next: string[]) => void;
}

export default function SouthIndianChartEditor({
  title,
  value,
  onChange,
}: SouthIndianChartEditorProps) {
  const [activeIndex, setActiveIndex] = useState<number>(1);
  const cells = value.length === 12 ? value : createEmptyChart();

  const updateCell = (index: number, nextText: string) => {
    const copy = [...cells];
    copy[index] = nextText;
    onChange(copy);
  };

  const toggleGrahaInActiveCell = (code: string) => {
    const current = (cells[activeIndex] || "").trim();
    const tokens = current ? current.split(/\s+/) : [];
    const exists = tokens.includes(code);
    const updated = exists
      ? tokens.filter((t) => t !== code).join(" ")
      : [...tokens, code].join(" ");
    updateCell(activeIndex, updated);
  };

  const renderCell = (row: number, col: number) => {
    const house = SOUTH_INDIAN_HOUSES.find(
      (h) => h.gridRow === row && h.gridCol === col,
    );
    if (!house) return null;
    const isSelected = activeIndex === house.index;
    return (
      <div
        key={`cell-${house.index}`}
        onClick={() => setActiveIndex(house.index)}
        className={`relative p-1 flex flex-col justify-between transition-colors cursor-pointer ${
          isSelected ? "bg-[#DCFCE7]/60 ring-2 ring-[#15803D] z-10" : "bg-white hover:bg-[#FAFAF5]"
        }`}
        style={{ border: "1px solid #6B78D8", minHeight: "56px" }}
      >
        <span className="text-[9px] font-semibold text-[#64748B] leading-none pointer-events-none">
          {house.rasiTa}
        </span>
        <input
          type="text"
          value={cells[house.index] || ""}
          onFocus={() => setActiveIndex(house.index)}
          onChange={(e) => updateCell(house.index, e.target.value)}
          placeholder="—"
          aria-label={`${title} ${house.rasiTa}`}
          className="w-full text-center text-[11px] font-bold text-[#1E293B] bg-transparent outline-hidden placeholder:text-[#CBD5E1]"
        />
      </div>
    );
  };

  return (
    <div className="bg-[#FAFAF5] border border-[#E2E8F0] rounded-2xl p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold text-[#14532D]">{title} கட்டம்</span>
        <button
          type="button"
          onClick={() => onChange(createEmptyChart())}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#475569] hover:text-red-600 cursor-pointer"
        >
          <Eraser className="w-3.5 h-3.5" />
          <span>அழி (Clear)</span>
        </button>
      </div>

      {/* 4x4 Perimeter South Indian Grid */}
      <div
        className="w-full max-w-[280px] mx-auto bg-white"
        style={{
          border: "2px solid #5B6AD0",
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gridTemplateRows: "repeat(4, 1fr)",
        }}
      >
        {[0, 1, 2, 3].map((col) => renderCell(0, col))}
        {renderCell(1, 0)}
        <div
          className="flex flex-col items-center justify-center text-center p-1 bg-[#FAFAF5]"
          style={{
            gridColumn: "2 / span 2",
            gridRow: "2 / span 2",
            border: "1.5px solid #5B6AD0",
          }}
        >
          <span className="text-sm font-black text-[#14532D]">{title}</span>
          <span className="text-[9px] text-[#475569] mt-0.5">
            கட்டத்தை தேர்ந்து கிரகங்களை சேர்க்கவும்
          </span>
        </div>
        {renderCell(1, 3)}
        {renderCell(2, 0)}
        {renderCell(2, 3)}
        {[0, 1, 2, 3].map((col) => renderCell(3, col))}
      </div>

      {/* Quick Planet Pills for Active House */}
      <div className="space-y-1">
        <p className="text-[10px] font-bold text-[#475569]">
          தேர்ந்தெடுத்த வீடு:{" "}
          <span className="text-[#14532D]">
            {SOUTH_INDIAN_HOUSES[activeIndex]?.rasiTa}
          </span>{" "}
          — விரைவு கிரக பொத்தான்கள்:
        </p>
        <div className="flex flex-wrap gap-1">
          {GRAHA_SHORTCUTS.map((g) => {
            const activeTokens = (cells[activeIndex] || "").trim().split(/\s+/);
            const active = activeTokens.includes(g.code);
            return (
              <button
                key={g.code}
                type="button"
                onClick={() => toggleGrahaInActiveCell(g.code)}
                title={g.label}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#15803D] text-white border-[#14532D]"
                    : "bg-white text-[#1E293B] border-[#CBD5E1] hover:bg-[#DCFCE7]"
                }`}
              >
                {g.code}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
