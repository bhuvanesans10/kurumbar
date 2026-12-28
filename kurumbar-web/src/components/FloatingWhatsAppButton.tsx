"use client";

import { MessageCircle } from "lucide-react";
import { useSiteSettings } from "@/lib/siteSettings";

const OFFICIAL_WHATSAPP_NUMBER = "917305347667";

export function buildKurumbarWhatsAppUrl(
  customMessage?: string,
  whatsappNumber = OFFICIAL_WHATSAPP_NUMBER,
): string {
  const defaultMsg =
    "வணக்கம்! குறும்பர் சமுதாய இணையதளம் (www.kurumbar.org) வழியாக உதவி / தகவல் தேவைப்படுகிறது.";
  const text = customMessage?.trim() || defaultMsg;
  const cleanNum = whatsappNumber.replace(/\D/g, "") || OFFICIAL_WHATSAPP_NUMBER;
  return `https://wa.me/${cleanNum}?text=${encodeURIComponent(text)}`;
}

export default function FloatingWhatsAppButton() {
  const settings = useSiteSettings();
  return (
    <a
      href={buildKurumbarWhatsAppUrl(undefined, settings.whatsappNumber)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp Support (${settings.helplinePhone})`}
      title={`WhatsApp: ${settings.helplinePhone}`}
      className="fixed right-4 bottom-5 z-50 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white shadow-xl border-2 border-white transition-transform hover:scale-105 active:scale-95"
    >
      <MessageCircle className="w-5 h-5 fill-white/20 shrink-0" />
      <span className="text-xs sm:text-sm font-black tracking-wide whitespace-nowrap">
        WhatsApp உதவி
      </span>
    </a>
  );
}
