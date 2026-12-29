"use client";

import { useEffect, useState } from "react";
import { getPublicApiBaseUrl } from "@/lib/apiConfig";
import { parseEncryptedResponse, secureApiFetch } from "@/lib/secureTransport";

export interface SiteSettingsData {
  helplinePhone: string;
  whatsappNumber: string;
  contactEmail: string;
  supportEmail: string;
  officeAddressTa: string;
  officeAddressEn: string;
  heroTitleTa: string;
  heroTitleEn: string;
  heroSubtitleTa: string;
  heroSubtitleEn: string;
  aboutTitleTa: string;
  aboutTitleEn: string;
  aboutBodyTa: string;
  aboutBodyEn: string;
  aboutImageUrl: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  helplinePhone: "+91 73053 47667",
  whatsappNumber: "917305347667",
  contactEmail: "megamalaimadam@gmail.com",
  supportEmail: "rsptamilnadu@gmail.com",
  officeAddressTa: "ஸ்ரீ கன்னிமார் மடம், மேகமலை, தேனி மாவட்டம், தமிழ்நாடு",
  officeAddressEn: "Sri Kannimar Madam, Megamalai, Theni District, Tamil Nadu",
  heroTitleTa: "தமிழ்நாடு குறும்பர் சமுதாய",
  heroTitleEn: "Tamil Nadu Kurumbar",
  heroSubtitleTa:
    "சரிபார்க்கப்பட்ட சமுதாய உறுப்பினர் பதிவு, அதிகாரப்பூர்வ QR டிஜிட்டல் அடையாள அட்டை, நம்பகமான வரன் தேடல் (Matrimony), பாரம்பரிய கைத்தறி கம்பளி மற்றும் கால்நடை சந்தை, மற்றும் சமுதாய வேலைவாய்ப்புகள் — அனைத்தும் ஒரே தளத்தில்.",
  heroSubtitleEn:
    "Official centralized registry with verifiable Digital QR Member ID cards, trusted community matrimony, traditional handloom wool & livestock trade, and verified employment opportunities — all in one unified platform.",
  aboutTitleTa: "பாரம்பரியமும் பெருமையும் கொண்ட குறும்பர் சமுதாயத்தின் வரலாறு",
  aboutTitleEn: "The Rich Heritage and Noble Purpose of the Kurumbar Community",
  aboutBodyTa:
    "குறும்பர் சமூகம் (குரும்பா / கும்பா கவுண்டர்) தமிழகத்தின் தொன்மையான மேய்ச்சல் மற்றும் வேளாண் நாகரிகத்தின் ஆணிவேராக விளங்கும் சமுதாயமாகும். செம்மறி ஆட்டு ரோமத்தில் பாரம்பரிய கைத்தறி கம்பளிகள் நெய்தல், இயற்கை விவசாயம் மற்றும் சமூக ஒற்றுமை ஆகியவற்றில் தலைமுறை தலைமுறையாக அளப்பரிய பங்களிப்பை ஆற்றி வருகின்றனர்.",
  aboutBodyEn:
    "The Kurumbar community represents one of the most ancient pastoral and agrarian traditions of South India. Renowned for their ethical livestock stewardship, handloom wool craftsmanship (Kambli), and deep reverence for nature, the community continues to be a cornerstone of rural harmony.",
  aboutImageUrl: "/images/realistic/temple_heritage.jpg",
};

let cachedSettings: SiteSettingsData | null = null;
let inflightPromise: Promise<SiteSettingsData> | null = null;

async function loadSiteSettings(): Promise<SiteSettingsData> {
  if (cachedSettings) return cachedSettings;
  if (!inflightPromise) {
    inflightPromise = (async () => {
      try {
        const res = await secureApiFetch(`${getPublicApiBaseUrl()}/site-settings`);
        if (res.ok) {
          const data = await parseEncryptedResponse<Partial<SiteSettingsData>>(res);
          cachedSettings = { ...DEFAULT_SITE_SETTINGS, ...data };
          return cachedSettings;
        }
      } catch {
        // fallback to defaults
      }
      return DEFAULT_SITE_SETTINGS;
    })();
  }
  return inflightPromise;
}

export function useSiteSettings(): SiteSettingsData {
  const [settings, setSettings] = useState<SiteSettingsData>(
    cachedSettings ?? DEFAULT_SITE_SETTINGS,
  );

  useEffect(() => {
    let active = true;
    void loadSiteSettings().then((data) => {
      if (active) setSettings(data);
    });
    return () => {
      active = false;
    };
  }, []);

  return settings;
}
