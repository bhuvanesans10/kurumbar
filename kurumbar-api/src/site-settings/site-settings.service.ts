import { Injectable } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { UpdateSiteSettingsDto } from "./dto/update-site-settings.dto";

export const DEFAULT_SITE_SETTINGS = {
  id: "default",
  helplinePhone: "+91 73053 47667",
  whatsappNumber: "917305347667",
  contactEmail: "megamalaimadam@gmail.com",
  supportEmail: "rsptamilnadu@gmail.com",
  officeAddressTa: "ஸ்ரீ கன்னிமார் மடம், மேகமலை, தேனி மாவட்டம், தமிழ்நாடு",
  officeAddressEn: "Sri Kannimar Madam, Megamalai, Theni District, Tamil Nadu",
  heroTitleTa: "தமிழ்நாடு குறும்பர் சமுதாய",
  heroTitleEn: "Tamil Nadu Kurumbar",
  heroSubtitleTa: "அதிகாரப்பூர்வ சமூக இணையதளம் & டிஜிட்டல் அடையாள அட்டை பதிவு",
  heroSubtitleEn: "Official Community Portal & Digital Member ID Registry",
  aboutTitleTa: "நமது பாரம்பரியமும் வரலாறும்",
  aboutTitleEn: "Our Heritage & History",
  aboutBodyTa:
    "தமிழ்நாட்டின் தொன்மையான குறும்பர் சமுதாயத்தின் கலாச்சாரம், குலதெய்வ வழிபாடு, கல்வி மற்றும் பொருளாதார முன்னேற்றத்திற்கான ஒருங்கிணைந்த டிஜிட்டல் தளம்.",
  aboutBodyEn:
    "A unified digital platform dedicated to preserving Kurumbar heritage, kuladeivam traditions, education, and community empowerment across Tamil Nadu.",
  aboutImageUrl: "/images/realistic/temple_heritage.jpg",
};

@Injectable()
export class SiteSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings() {
    const existing = await this.prisma.siteSetting.findUnique({
      where: { id: "default" },
    });
    if (existing) {
      return existing;
    }
    return {
      ...DEFAULT_SITE_SETTINGS,
      updatedAt: new Date(0),
    };
  }

  async updateSettings(dto: UpdateSiteSettingsDto) {
    const data = Object.fromEntries(
      Object.entries(dto).filter(([, v]) => v !== undefined),
    );
    return this.prisma.siteSetting.upsert({
      where: { id: "default" },
      create: {
        ...DEFAULT_SITE_SETTINGS,
        ...data,
        id: "default",
      },
      update: data,
    });
  }
}
