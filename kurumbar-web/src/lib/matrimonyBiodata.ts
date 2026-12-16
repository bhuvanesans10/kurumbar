export type MatrimonyStatusType = "PENDING" | "APPROVED" | "REJECTED" | "MARRIED";
export type MatrimonyGenderType = "MALE" | "FEMALE" | "OTHER";

export interface MatrimonyBiodataProfile {
  id: string;
  profileId: string;
  nameTa: string;
  nameEn: string;
  gender: MatrimonyGenderType;
  age: number;
  dob: string | null;
  birthTime: string | null;
  height: string | null;
  education: string;
  profession: string;
  income: string | null;
  kulam: string;
  subKulam: string | null;
  kuladeivam: string | null;
  raasi: string | null;
  nakshatram: string | null;
  lagnam: string | null;
  dosham: string | null;
  siblings: string | null;
  district: string;
  city: string | null;
  fatherName: string | null;
  motherName: string | null;
  contactPhone: string;
  maskedPhone: string;
  isPhoneVisible: boolean;
  hasHoroscope: boolean;
  photoUrl: string | null;
  horoscopeDate: string | null;
  horoscopeUrl: string | null;
  horoscopeFileName: string | null;
  rasiChart: string[] | null;
  navamsamChart: string[] | null;
  expectations: string | null;
  status: MatrimonyStatusType;
  approvedAt: string | null;
  createdAt?: string;
}

export interface BiodataHeaderConfig {
  centerTitleTa: string;
  deityInvocationTa: string;
  regionTa: string;
  contactNo: string;
  feeNoteTa: string;
  leftEmblemUrl: string;
  rightEmblemUrl: string;
  watermarkUrl: string;
}

export const OFFICIAL_BIODATA_LOGO_URL = "/brand/kurumbar-biodata-logo.png";

export const DEFAULT_BIODATA_HEADER: BiodataHeaderConfig = {
  centerTitleTa: "குறும்பர் திருமண தகவல் மையம்",
  deityInvocationTa: "ஸ்ரீ வீரப்பத்திர சுவாமி துணை",
  regionTa: "தமிழ்நாடு",
  contactNo: "+91 94432 12345",
  feeNoteTa: "பதிவு கட்டணம் : இலவசம் (குறும்பர் சமுதாய நல தளம்)",
  leftEmblemUrl: OFFICIAL_BIODATA_LOGO_URL,
  rightEmblemUrl: OFFICIAL_BIODATA_LOGO_URL,
  watermarkUrl: OFFICIAL_BIODATA_LOGO_URL,
};

export const BIODATA_HEADER_STORAGE_KEY = "kurumbar_biodata_header_config_v2";

export function loadSavedBiodataHeader(): BiodataHeaderConfig {
  if (typeof window === "undefined") {
    return DEFAULT_BIODATA_HEADER;
  }
  try {
    const raw = window.localStorage.getItem(BIODATA_HEADER_STORAGE_KEY);
    if (!raw) return DEFAULT_BIODATA_HEADER;
    const parsed = JSON.parse(raw) as Partial<BiodataHeaderConfig>;
    return {
      centerTitleTa: parsed.centerTitleTa?.trim() || DEFAULT_BIODATA_HEADER.centerTitleTa,
      deityInvocationTa:
        parsed.deityInvocationTa?.trim() || DEFAULT_BIODATA_HEADER.deityInvocationTa,
      regionTa: parsed.regionTa?.trim() || DEFAULT_BIODATA_HEADER.regionTa,
      contactNo: parsed.contactNo?.trim() || DEFAULT_BIODATA_HEADER.contactNo,
      feeNoteTa: parsed.feeNoteTa?.trim() || DEFAULT_BIODATA_HEADER.feeNoteTa,
      leftEmblemUrl: OFFICIAL_BIODATA_LOGO_URL,
      rightEmblemUrl: OFFICIAL_BIODATA_LOGO_URL,
      watermarkUrl: OFFICIAL_BIODATA_LOGO_URL,
    };
  } catch {
    return DEFAULT_BIODATA_HEADER;
  }
}

export function saveBiodataHeader(config: BiodataHeaderConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BIODATA_HEADER_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export interface SouthIndianHouseMeta {
  index: number;
  rasiTa: string;
  rasiEn: string;
  gridRow: number; // 0..3
  gridCol: number; // 0..3
}

/**
 * Standard South Indian Rasi / Navamsam 4x4 perimeter chart layout.
 * Index 0 starts at top-left (Meenam / Pisces) and advances clockwise.
 */
export const SOUTH_INDIAN_HOUSES: SouthIndianHouseMeta[] = [
  { index: 0, rasiTa: "மீனம்", rasiEn: "Pisces", gridRow: 0, gridCol: 0 },
  { index: 1, rasiTa: "மேஷம்", rasiEn: "Aries", gridRow: 0, gridCol: 1 },
  { index: 2, rasiTa: "ரிஷபம்", rasiEn: "Taurus", gridRow: 0, gridCol: 2 },
  { index: 3, rasiTa: "மிதுனம்", rasiEn: "Gemini", gridRow: 0, gridCol: 3 },
  { index: 4, rasiTa: "கடகம்", rasiEn: "Cancer", gridRow: 1, gridCol: 3 },
  { index: 5, rasiTa: "சிம்மம்", rasiEn: "Leo", gridRow: 2, gridCol: 3 },
  { index: 6, rasiTa: "கன்னி", rasiEn: "Virgo", gridRow: 3, gridCol: 3 },
  { index: 7, rasiTa: "துலாம்", rasiEn: "Libra", gridRow: 3, gridCol: 2 },
  { index: 8, rasiTa: "விருச்சிகம்", rasiEn: "Scorpio", gridRow: 3, gridCol: 1 },
  { index: 9, rasiTa: "தனுசு", rasiEn: "Sagittarius", gridRow: 3, gridCol: 0 },
  { index: 10, rasiTa: "மகரம்", rasiEn: "Capricorn", gridRow: 2, gridCol: 0 },
  { index: 11, rasiTa: "கும்பம்", rasiEn: "Aquarius", gridRow: 1, gridCol: 0 },
];

export const RAASI_OPTIONS: string[] = [
  "மேஷம் (Mesham)",
  "ரிஷபம் (Rishabam)",
  "மிதுனம் (Mithunam)",
  "கடகம் (Kadagam)",
  "சிம்மம் (Simmam)",
  "கன்னி (Kanni)",
  "துலாம் (Thulam)",
  "விருச்சிகம் (Viruchigam)",
  "தனுசு (Dhanusu)",
  "மகரம் (Magaram)",
  "கும்பம் (Kumbam)",
  "மீனம் (Meenam)",
];

export const NAKSHATRAM_OPTIONS: string[] = [
  "அஸ்வினி (Ashwini)",
  "பரணி (Bharani)",
  "கார்த்திகை (Krithigai)",
  "ரோகிணி (Rohini)",
  "மிருகசீரிஷம் (Mrigashirsha)",
  "திருவாதிரை (Thiruvathirai)",
  "புனர்பூசம் (Punarpoosam)",
  "பூசம் (Poosam)",
  "ஆயில்யம் (Ayilyam)",
  "மகம் (Magam)",
  "பூரம் (Pooram)",
  "உத்திரம் (Uthiram)",
  "ஹஸ்தம் (Hastham)",
  "சித்திரை (Chithirai)",
  "சுவாதி (Swathi)",
  "விசாகம் (Visagam)",
  "அனுஷம் (Anusham)",
  "கேட்டை (Kettai)",
  "மூலம் (Moolam)",
  "பூராடம் (Pooradam)",
  "உத்திராடம் (Uthiradam)",
  "திருவோணம் (Thiruvonam)",
  "அவிட்டம் (Avittam)",
  "சதயம் (Sathayam)",
  "பூரட்டாதி (Poorattathi)",
  "உத்திரட்டாதி (Uthirattathi)",
  "ரேவதி (Revathi)",
];

export const DOSHAM_OPTIONS: string[] = [
  "இல்லை (No Dosham)",
  "சுத்த ஜாதகம் (Sudha Jathagam)",
  "செவ்வாய் தோஷம் (Sevvai Dosham)",
  "ராகு-கேது தோஷம் (Rahu-Ketu Dosham)",
  "நாக தோஷம் (Naga Dosham)",
];

export const GRAHA_SHORTCUTS: Array<{ code: string; label: string }> = [
  { code: "ல", label: "லக்னம்" },
  { code: "சூ", label: "சூரியன்" },
  { code: "சந்", label: "சந்திரன்" },
  { code: "செ", label: "செவ்வாய்" },
  { code: "பு", label: "புதன்" },
  { code: "குரு", label: "குரு" },
  { code: "சு", label: "சுக்கிரன்" },
  { code: "சனி", label: "சனி" },
  { code: "ரா", label: "ராகு" },
  { code: "கே", label: "கேது" },
];

export function createEmptyChart(): string[] {
  return Array.from({ length: 12 }, () => "");
}

export function maskPhoneClient(rawPhone: string | null | undefined): string {
  if (!rawPhone || !rawPhone.trim()) return "**********";
  const digits = rawPhone.replace(/\D/g, "");
  const normalized =
    digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  if (normalized.length >= 10) {
    return `${normalized.slice(0, 5)}${"*".repeat(normalized.length - 5)}`;
  }
  if (normalized.length >= 6) {
    return `${normalized.slice(0, 4)}${"*".repeat(normalized.length - 4)}`;
  }
  if (normalized.length >= 3) {
    return `${normalized.slice(0, 2)}${"*".repeat(Math.max(4, normalized.length - 2))}`;
  }
  return "**********";
}

export function getDisplayPhone(profile: MatrimonyBiodataProfile): string {
  const canShow =
    profile.isPhoneVisible &&
    profile.status === "APPROVED" &&
    profile.hasHoroscope;
  return canShow
    ? profile.contactPhone
    : profile.maskedPhone || maskPhoneClient(profile.contactPhone);
}

export function formatTamilShortDate(raw: string | null | undefined): string {
  if (!raw || !raw.trim()) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    return `${dd}.${mm}.${now.getFullYear()}`;
  }
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [yyyy, mm, dd] = trimmed.split("-");
    return `${dd}.${mm}.${yyyy}`;
  }
  return trimmed;
}

export function stripParentheticalEn(value: string | null | undefined): string {
  if (!value) return "";
  return value.trim();
}

export async function fileToOptimizedDataUrl(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number; allowPdf?: boolean } = {},
): Promise<{ dataUrl: string; fileName: string }> {
  const { maxWidth = 1000, maxHeight = 1400, quality = 0.85, allowPdf = false } = options;

  if (file.type === "application/pdf") {
    if (!allowPdf) {
      throw new Error("JPG, PNG அல்லது WEBP படத்தை பதிவேற்றவும் (Please upload an image file).");
    }
    if (file.size > 4 * 1024 * 1024) {
      throw new Error("PDF கோப்பு 4MB-க்கு குறைவாக இருக்க வேண்டும் (PDF must be under 4MB).");
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => reject(new Error("Failed to read PDF file."));
      reader.readAsDataURL(file);
    });
    return { dataUrl, fileName: file.name };
  }

  if (!file.type.startsWith("image/")) {
    throw new Error(
      allowPdf
        ? "JPG, PNG, WEBP அல்லது PDF கோப்பை தேர்ந்தெடுக்கவும் (Upload JPG, PNG, WEBP, or PDF)."
        : "JPG, PNG அல்லது WEBP படத்தை தேர்ந்தெடுக்கவும் (Upload JPG, PNG, or WEBP).",
    );
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("கோப்பு அளவு 10MB-க்கு குறைவாக இருக்க வேண்டும் (File must be under 10MB).");
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Invalid image file."));
    image.src = rawDataUrl;
  });

  let targetW = img.naturalWidth || img.width;
  let targetH = img.naturalHeight || img.height;
  const ratio = Math.min(maxWidth / targetW, maxHeight / targetH, 1);
  targetW = Math.max(1, Math.round(targetW * ratio));
  targetH = Math.max(1, Math.round(targetH * ratio));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { dataUrl: rawDataUrl, fileName: file.name };
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  return {
    dataUrl: canvas.toDataURL("image/jpeg", quality),
    fileName: file.name,
  };
}

export function buildBiodataRows(
  profile: MatrimonyBiodataProfile,
): Array<{ label: string; value: string; isPhoneRow?: boolean }> {
  const rasiStar =
    profile.raasi || profile.nakshatram
      ? `${profile.raasi || "-"} / ${profile.nakshatram || "-"}`
      : "-";
  const locationText =
    profile.city && profile.city.trim() !== profile.district.trim()
      ? `${profile.city}, ${profile.district}`
      : profile.district || "-";

  const displayPhone = getDisplayPhone(profile);

  return [
    {
      label: "பெயர்",
      value:
        profile.nameTa && profile.nameEn && profile.nameTa !== profile.nameEn
          ? `${profile.nameTa} (${profile.nameEn})`
          : profile.nameTa || profile.nameEn || "-",
    },
    { label: "குலம்", value: profile.kulam || "-" },
    { label: "பிறந்த தேதி", value: formatTamilShortDate(profile.dob) },
    { label: "பிறந்த நேரம்", value: profile.birthTime || "-" },
    { label: "ராசி / நட்சத்திரம்", value: rasiStar },
    { label: "லக்னம்", value: profile.lagnam || "-" },
    { label: "உயரம்", value: profile.height || "-" },
    { label: "குலதெய்வம்", value: profile.kuladeivam || "-" },
    { label: "கல்வித் தகுதி", value: profile.education || "-" },
    { label: "தொழில் / பதவி", value: profile.profession || "-" },
    { label: "உடன் பிறந்தவர்கள்", value: profile.siblings || "-" },
    { label: "மாத வருமானம்", value: profile.income || "-" },
    { label: "தந்தை பெயர்", value: profile.fatherName || "-" },
    { label: "தாயார் பெயர்", value: profile.motherName || "-" },
    {
      label: "கைபேசி எண்",
      value: displayPhone,
      isPhoneRow: true,
    },
    { label: "இடம்", value: locationText },
  ];
}

function loadCanvasImage(src: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!src || !src.trim()) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const clean = text.trim();
  if (!clean) return ["-"];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        // Long single token without spaces — break safely
        let chunk = "";
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.length > 0 ? lines.slice(0, maxLines) : ["-"];
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const ratio = Math.min(w / Math.max(1, img.naturalWidth), h / Math.max(1, img.naturalHeight));
  const dw = img.naturalWidth * ratio;
  const dh = img.naturalHeight * ratio;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawSouthIndianChartCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  title: string,
  houses: string[] | null,
  fontFamily: string,
): void {
  const cell = size / 4;

  // Outer crisp white panel
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.fillRect(x, y, size, size);

  // Outer indigo-violet border matching traditional Tamil Jathagam sheet
  ctx.strokeStyle = "#5B6AD0";
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, size, size);

  // Draw 12 outer cells
  ctx.strokeStyle = "#6B78D8";
  ctx.lineWidth = 2.5;
  for (const house of SOUTH_INDIAN_HOUSES) {
    const cx = x + house.gridCol * cell;
    const cy = y + house.gridRow * cell;
    ctx.strokeRect(cx, cy, cell, cell);

    const content = (houses?.[house.index] || "").trim();
    if (content) {
      ctx.fillStyle = "#1E293B";
      ctx.font = `700 20px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lines = wrapCanvasLines(ctx, content, cell - 14, 3);
      const lineHeight = 25;
      const startY = cy + cell / 2 - ((lines.length - 1) * lineHeight) / 2;
      lines.forEach((line, idx) => {
        ctx.fillText(line, cx + cell / 2, startY + idx * lineHeight);
      });
    }
  }

  // Center 2x2 merged box border + Title
  ctx.strokeStyle = "#5B6AD0";
  ctx.lineWidth = 3;
  ctx.strokeRect(x + cell, y + cell, cell * 2, cell * 2);

  ctx.fillStyle = "#14532D";
  ctx.font = `800 30px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, x + size / 2, y + size / 2);
}

/**
 * Renders the Matrimony Biodata Sheet onto an exact A4 Portrait canvas (1588 x 2246 px, ratio 210:297).
 * Guarantees 100% consistent visual output across desktop, mobile, PNG downloads, and A4 printing.
 */
export async function renderBiodataToCanvas(
  profile: MatrimonyBiodataProfile,
  header: BiodataHeaderConfig = DEFAULT_BIODATA_HEADER,
): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  const WIDTH = 1588;
  const HEIGHT = 2246;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is not available.");
  }

  const fontFamily =
    '"Noto Sans Tamil", "Latha", "Inter", system-ui, -apple-system, sans-serif';

  // Load images concurrently (always use the single official Kurumbar medallion logo)
  const defaultPhoto =
    profile.gender === "FEMALE"
      ? "/images/realistic/bride_priyadarshini.jpg"
      : "/images/realistic/groom_karthikeyan.jpg";

  const isPdfHoroscope = Boolean(
    profile.horoscopeUrl?.startsWith("data:application/pdf"),
  );
  const [logoImg, photoImg, horoscopeImg] = await Promise.all([
    loadCanvasImage(OFFICIAL_BIODATA_LOGO_URL),
    loadCanvasImage(profile.photoUrl || defaultPhoto),
    profile.horoscopeUrl && !isPdfHoroscope
      ? loadCanvasImage(profile.horoscopeUrl)
      : Promise.resolve(null),
  ]);

  // 1. Crisp A4 white sheet + subtle border
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, WIDTH - 48, HEIGHT - 48);

  // 2. Center subtle Kurumbar medallion logo watermark inside the biodata pad
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.1;
    drawContainImage(ctx, logoImg, 274, 410, 1040, 1040);
    ctx.restore();
  }

  // 3. Top Header Section (Left Official Logo + Centered Tamil Banner + Right Official Logo)
  if (logoImg) {
    drawContainImage(ctx, logoImg, 54, 52, 232, 232);
    drawContainImage(ctx, logoImg, WIDTH - 286, 52, 232, 232);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Center Line 1: Main Title (traditional warm golden outlined heading)
  ctx.font = `900 44px ${fontFamily}`;
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#4A2C00";
  ctx.strokeText(header.centerTitleTa, WIDTH / 2, 92, 1000);
  ctx.fillStyle = "#EAB308";
  ctx.fillText(header.centerTitleTa, WIDTH / 2, 92, 1000);

  // Center Line 2: Deity Invocation (crimson/maroon with dark outline)
  ctx.font = `800 38px ${fontFamily}`;
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#2E0808";
  ctx.strokeText(header.deityInvocationTa, WIDTH / 2, 152, 960);
  ctx.fillStyle = "#B91C1C";
  ctx.fillText(header.deityInvocationTa, WIDTH / 2, 152, 960);

  // Center Line 3: Region
  ctx.font = `800 32px ${fontFamily}`;
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#4A2C00";
  ctx.strokeText(header.regionTa, WIDTH / 2, 204, 800);
  ctx.fillStyle = "#D97706";
  ctx.fillText(header.regionTa, WIDTH / 2, 204, 800);

  // Center Line 4: Contact No
  const contactLabel = "Contact No : ";
  ctx.font = `800 32px ${fontFamily}`;
  const labelW = ctx.measureText(contactLabel).width;
  const numW = ctx.measureText(header.contactNo).width;
  const totalContactW = labelW + numW;
  const startContactX = WIDTH / 2 - totalContactW / 2;
  ctx.textAlign = "left";
  ctx.fillStyle = "#991B1B";
  ctx.fillText(contactLabel, startContactX, 258);
  ctx.fillStyle = "#111827";
  ctx.fillText(header.contactNo, startContactX + labelW, 258);

  // Center Line 5: Fee / Platform Banner
  ctx.textAlign = "center";
  ctx.font = `800 28px ${fontFamily}`;
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#0F172A";
  ctx.strokeText(header.feeNoteTa, WIDTH / 2, 314, 1020);
  ctx.fillStyle = "#0F766E";
  ctx.fillText(header.feeNoteTa, WIDTH / 2, 314, 1020);

  // Thin accent divider below header
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 352);
  ctx.lineTo(WIDTH - 64, 352);
  ctx.stroke();

  // 4. Top Meta Row: பதிவு எண் | தோஷம் | தேதி
  const metaY = 398;
  ctx.textAlign = "left";
  ctx.font = `800 25px ${fontFamily}`;
  ctx.fillStyle = "#111827";
  ctx.fillText("பதிவு எண்", 78, metaY);
  ctx.fillText(":", 365, metaY);
  ctx.fillStyle = "#991B1B";
  ctx.fillText(profile.profileId || "-", 396, metaY);

  ctx.fillStyle = "#111827";
  ctx.fillText("தோஷம் :", 690, metaY);
  ctx.fillStyle = "#991B1B";
  ctx.fillText(profile.dosham || "இல்லை", 815, metaY, 320);

  ctx.fillStyle = "#991B1B";
  ctx.fillText("தேதி :", 1180, metaY);
  ctx.fillStyle = "#111827";
  ctx.fillText(formatTamilShortDate(profile.horoscopeDate), 1280, metaY);

  // 5. Left Column (16 Biodata Key-Value Rows) + Right Column (Candidate Portrait Photo)
  const rows = buildBiodataRows(profile);
  const labelX = 78;
  const colonX = 365;
  const valueX = 396;
  const photoX = 994;
  const photoY = 474;
  const photoW = 516;
  const photoH = 684;

  let currentY = 468;
  const rowGap = 61;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const inPhotoZone = currentY >= photoY - 24 && currentY <= photoY + photoH + 90;
    const maxValWidth = inPhotoZone ? photoX - valueX - 28 : WIDTH - valueX - 78;

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = `800 24px ${fontFamily}`;
    ctx.fillStyle = "#111827";
    ctx.fillText(row.label, labelX, currentY);
    ctx.fillText(":", colonX, currentY);

    ctx.font = `700 24px ${fontFamily}`;
    const valueLines = wrapCanvasLines(ctx, row.value, maxValWidth, 2);

    if (row.isPhoneRow) {
      const unlocked =
        profile.isPhoneVisible && profile.status === "APPROVED" && profile.hasHoroscope;
      ctx.fillStyle = unlocked ? "#14532D" : "#991B1B";
      ctx.fillText(valueLines[0], valueX, currentY);

      const phoneWidth = ctx.measureText(valueLines[0]).width;
      ctx.font = `700 18px ${fontFamily}`;
      ctx.fillStyle = unlocked ? "#15803D" : "#B45309";
      const badgeText = unlocked
        ? " ✓ அங்கீகரிக்கப்பட்டது"
        : " (அங்கீகாரத்திற்கு பின் முழு எண்)";
      ctx.fillText(badgeText, valueX + phoneWidth + 8, currentY + 4);
      currentY += rowGap;
    } else {
      ctx.fillStyle = "#991B1B";
      valueLines.forEach((line, lineIdx) => {
        ctx.fillText(line, valueX, currentY + lineIdx * 34);
      });
      currentY += valueLines.length > 1 ? rowGap + 24 : rowGap;
    }
  }

  // Draw Candidate Portrait Photo on right
  ctx.save();
  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(photoX, photoY, photoW, photoH);
  if (photoImg) {
    drawCoverImage(ctx, photoImg, photoX, photoY, photoW, photoH);
  }
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 4;
  ctx.strokeRect(photoX, photoY, photoW, photoH);
  ctx.restore();

  // Verification / Approval Stamp directly below Photo
  const stampY = photoY + photoH + 22;
  const isApprovedUnlocked =
    profile.status === "APPROVED" && profile.hasHoroscope && profile.isPhoneVisible;
  ctx.fillStyle = isApprovedUnlocked ? "#DCFCE7" : "#FEF9C3";
  ctx.strokeStyle = isApprovedUnlocked ? "#15803D" : "#CA8A04";
  ctx.lineWidth = 2.5;
  ctx.fillRect(photoX, stampY, photoW, 56);
  ctx.strokeRect(photoX, stampY, photoW, 56);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 20px ${fontFamily}`;
  ctx.fillStyle = isApprovedUnlocked ? "#14532D" : "#854D0E";
  ctx.fillText(
    isApprovedUnlocked
      ? "✓ நிர்வாகம் அங்கீகரித்த ஜாதகம் (Verified)"
      : "⏳ சரிபார்ப்பில் • அங்கீகாரத்திற்கு பின் போன் எண்",
    photoX + photoW / 2,
    stampY + 28,
    photoW - 16,
  );

  // 6. Bottom Horoscope Section: Render legacy Kattam grids ONLY if populated; otherwise render user-uploaded Jathagam
  const hasChartData = Boolean(
    profile.rasiChart?.some((c) => c.trim().length > 0) ||
      profile.navamsamChart?.some((c) => c.trim().length > 0),
  );
  const chartSize = 440;
  const chartY = Math.max(currentY + 34, 1656);
  const clampedChartY = Math.min(chartY, HEIGHT - chartSize - 110);

  if (hasChartData) {
    const leftChartX = 110;
    const rightChartX = WIDTH - 110 - chartSize;

    drawSouthIndianChartCanvas(
      ctx,
      leftChartX,
      clampedChartY,
      chartSize,
      "ராசி",
      profile.rasiChart,
      fontFamily,
    );
    drawSouthIndianChartCanvas(
      ctx,
      rightChartX,
      clampedChartY,
      chartSize,
      "நவாம்சம்",
      profile.navamsamChart,
      fontFamily,
    );
  } else {
    const boxX = 110;
    const boxW = WIDTH - 220;
    const boxH = chartSize;
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.fillRect(boxX, clampedChartY, boxW, boxH);
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 3;
    ctx.strokeRect(boxX, clampedChartY, boxW, boxH);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 22px ${fontFamily}`;
    ctx.fillStyle = "#14532D";
    ctx.fillText(
      "பதிவேற்றிய ஜாதகம் (Uploaded Jathagam)",
      WIDTH / 2,
      clampedChartY + 26,
    );

    if (horoscopeImg) {
      drawContainImage(
        ctx,
        horoscopeImg,
        boxX + 20,
        clampedChartY + 48,
        boxW - 40,
        boxH - 64,
      );
    } else if (isPdfHoroscope && profile.hasHoroscope) {
      ctx.font = `700 22px ${fontFamily}`;
      ctx.fillStyle = "#1E293B";
      ctx.fillText(
        `PDF ஜாதக ஆவணம் இணைக்கப்பட்டுள்ளது (${profile.horoscopeFileName || "horoscope.pdf"})`,
        WIDTH / 2,
        clampedChartY + boxH / 2 + 12,
      );
    } else {
      ctx.font = `700 20px ${fontFamily}`;
      ctx.fillStyle = "#64748B";
      ctx.fillText(
        "ஜாதகம் பதிவேற்றப்படவில்லை",
        WIDTH / 2,
        clampedChartY + boxH / 2 + 12,
      );
    }
  }

  // 7. Clean Footer Bar
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 18px ${fontFamily}`;
  ctx.fillStyle = "#64748B";
  ctx.fillText(
    `${header.centerTitleTa}  •  ${header.contactNo}  •  www.kurumbar.org`,
    WIDTH / 2,
    HEIGHT - 56,
  );

  return canvas;
}

function buildA4PdfBlobFromJpeg(
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number,
): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // object 0 is free head
  let currentOffset = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    currentOffset += bytes.length;
  };
  const pushStr = (text: string) => {
    pushBytes(encoder.encode(text));
  };

  pushStr("%PDF-1.4\n");
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // 1: Catalog
  offsets.push(currentOffset);
  pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 2: Pages
  offsets.push(currentOffset);
  pushStr("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  // 3: Single A4 Portrait Page (210mm x 297mm = 595.28 x 841.89 pt)
  offsets.push(currentOffset);
  pushStr(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
  );

  // 4: JPEG Image XObject
  offsets.push(currentOffset);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  );
  pushBytes(jpegBytes);
  pushStr("\nendstream\nendobj\n");

  // 5: Page Content Stream drawing image full-bleed onto A4
  const contentStream = "q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n";
  offsets.push(currentOffset);
  pushStr(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`,
  );

  // Cross-reference table
  const xrefOffset = currentOffset;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  );

  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

export async function downloadBiodataPdf(
  profile: MatrimonyBiodataProfile,
  header: BiodataHeaderConfig = DEFAULT_BIODATA_HEADER,
): Promise<void> {
  const canvas = await renderBiodataToCanvas(profile, header);
  const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.95);
  const base64Part = jpegDataUrl.split(",")[1] || "";
  const binaryStr = window.atob(base64Part);
  const jpegBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    jpegBytes[i] = binaryStr.charCodeAt(i);
  }

  const pdfBlob = buildA4PdfBlobFromJpeg(jpegBytes, canvas.width, canvas.height);
  const blobUrl = URL.createObjectURL(pdfBlob);
  const link = document.createElement("a");
  const safeId = (profile.profileId || "biodata").replace(/[^a-zA-Z0-9_-]/g, "_");
  link.download = `${safeId}_A4_Biodata.pdf`;
  link.href = blobUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}

export async function downloadBiodataPng(
  profile: MatrimonyBiodataProfile,
  header: BiodataHeaderConfig = DEFAULT_BIODATA_HEADER,
): Promise<void> {
  const canvas = await renderBiodataToCanvas(profile, header);
  const dataUrl = canvas.toDataURL("image/png", 1.0);
  const link = document.createElement("a");
  const safeId = (profile.profileId || "biodata").replace(/[^a-zA-Z0-9_-]/g, "_");
  link.download = `${safeId}_A4_Biodata.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function printBiodataA4(
  profile: MatrimonyBiodataProfile,
  header: BiodataHeaderConfig = DEFAULT_BIODATA_HEADER,
): Promise<void> {
  const canvas = await renderBiodataToCanvas(profile, header);
  const imgDataUrl = canvas.toDataURL("image/png", 1.0);

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  doc.open();
  doc.write(`<!doctype html>
<html lang="ta">
  <head>
    <meta charset="utf-8" />
    <title>${profile.profileId} - A4 Biodata</title>
    <style>
      @page {
        size: A4 portrait;
        margin: 0;
      }
      html, body {
        margin: 0;
        padding: 0;
        width: 210mm;
        height: 297mm;
        background: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      img {
        width: 210mm;
        height: 297mm;
        object-fit: contain;
        display: block;
      }
    </style>
  </head>
  <body>
    <img src="${imgDataUrl}" alt="${profile.profileId} Biodata" />
  </body>
</html>`);
  doc.close();

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  iframe.contentWindow.onafterprint = cleanup;
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(cleanup, 15000);
  }, 300);
}
