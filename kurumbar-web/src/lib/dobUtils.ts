export interface DobMonthOption {
  value: number; // 1..12
  labelTa: string;
  labelEn: string;
  shortEn: string;
}

export const DOB_MONTHS: readonly DobMonthOption[] = [
  { value: 1, labelTa: "01 - ஜனவரி (Jan)", labelEn: "01 - January", shortEn: "Jan" },
  { value: 2, labelTa: "02 - பிப்ரவரி (Feb)", labelEn: "02 - February", shortEn: "Feb" },
  { value: 3, labelTa: "03 - மார்ச் (Mar)", labelEn: "03 - March", shortEn: "Mar" },
  { value: 4, labelTa: "04 - ஏப்ரல் (Apr)", labelEn: "04 - April", shortEn: "Apr" },
  { value: 5, labelTa: "05 - மே (May)", labelEn: "05 - May", shortEn: "May" },
  { value: 6, labelTa: "06 - ஜூன் (Jun)", labelEn: "06 - June", shortEn: "Jun" },
  { value: 7, labelTa: "07 - ஜூலை (Jul)", labelEn: "07 - July", shortEn: "Jul" },
  { value: 8, labelTa: "08 - ஆகஸ்ட் (Aug)", labelEn: "08 - August", shortEn: "Aug" },
  { value: 9, labelTa: "09 - செப்டம்பர் (Sep)", labelEn: "09 - September", shortEn: "Sep" },
  { value: 10, labelTa: "10 - அக்டோபர் (Oct)", labelEn: "10 - October", shortEn: "Oct" },
  { value: 11, labelTa: "11 - நவம்பர் (Nov)", labelEn: "11 - November", shortEn: "Nov" },
  { value: 12, labelTa: "12 - டிசம்பர் (Dec)", labelEn: "12 - December", shortEn: "Dec" },
];

export interface ParsedIsoDate {
  year: number;
  month: number;
  day: number;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(month: number, year?: number): number {
  if (month === 2) {
    if (year === undefined) {
      return 29;
    }
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

/**
 * Generates descending list of eligible birth years (newest first for fast selection).
 * Defaults to minAge=18, maxAge=100 relative to `referenceDate`.
 */
export function getEligibleBirthYears(
  minAge = 18,
  maxAge = 100,
  referenceDate: Date = new Date(),
): number[] {
  const currentYear = referenceDate.getFullYear();
  const maxYear = currentYear - minAge;
  const minYear = currentYear - maxAge;
  const years: number[] = [];
  for (let y = maxYear; y >= minYear; y--) {
    years.push(y);
  }
  return years;
}

/**
 * Parses an ISO date string `YYYY-MM-DD` strictly without timezone shifting.
 */
export function parseIsoDate(isoDate: string): ParsedIsoDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) return null;
  const maxDays = getDaysInMonth(month, year);
  if (day < 1 || day > maxDays) return null;

  return { year, month, day };
}

export function buildIsoDate(year: number, month: number, day: number): string {
  const maxDays = getDaysInMonth(month, year);
  const safeDay = Math.min(Math.max(1, day), maxDays);
  const y = String(year).padStart(4, "0");
  const m = String(month).padStart(2, "0");
  const d = String(safeDay).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Computes exact age in full years taking month and day into account.
 */
export function calculateAgeFromIso(
  isoDate: string,
  referenceDate: Date = new Date(),
): number | null {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return null;

  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth() + 1;
  const refDay = referenceDate.getDate();

  let age = refYear - parsed.year;
  if (refMonth < parsed.month || (refMonth === parsed.month && refDay < parsed.day)) {
    age -= 1;
  }
  return age;
}

/**
 * Formats `YYYY-MM-DD` to human-friendly `DD-MMM-YYYY` (e.g. `14-Aug-1998`).
 */
export function formatDobDisplay(isoDate: string): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;
  const monthInfo = DOB_MONTHS[parsed.month - 1];
  const dayStr = String(parsed.day).padStart(2, "0");
  return `${dayStr}-${monthInfo.shortEn}-${parsed.year}`;
}
