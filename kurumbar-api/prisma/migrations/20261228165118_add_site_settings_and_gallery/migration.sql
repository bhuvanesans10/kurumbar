BEGIN;

-- CreateTable
CREATE TABLE "site_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "helplinePhone" TEXT NOT NULL DEFAULT '+91 73053 47667',
    "whatsappNumber" TEXT NOT NULL DEFAULT '917305347667',
    "contactEmail" TEXT NOT NULL DEFAULT 'megamalaimadam@gmail.com',
    "supportEmail" TEXT NOT NULL DEFAULT 'rsptamilnadu@gmail.com',
    "officeAddressTa" TEXT NOT NULL DEFAULT 'ஸ்ரீ கன்னிமார் மடம், மேகமலை, தேனி மாவட்டம், தமிழ்நாடு',
    "officeAddressEn" TEXT NOT NULL DEFAULT 'Sri Kannimar Madam, Megamalai, Theni District, Tamil Nadu',
    "heroTitleTa" TEXT NOT NULL DEFAULT 'தமிழ்நாடு குறும்பர் சமுதாய',
    "heroTitleEn" TEXT NOT NULL DEFAULT 'Tamil Nadu Kurumbar',
    "heroSubtitleTa" TEXT NOT NULL DEFAULT 'அதிகாரப்பூர்வ சமூக இணையதளம் & டிஜிட்டல் அடையாள அட்டை பதிவு',
    "heroSubtitleEn" TEXT NOT NULL DEFAULT 'Official Community Portal & Digital Member ID Registry',
    "aboutTitleTa" TEXT NOT NULL DEFAULT 'நமது பாரம்பரியமும் வரலாறும்',
    "aboutTitleEn" TEXT NOT NULL DEFAULT 'Our Heritage & History',
    "aboutBodyTa" TEXT NOT NULL DEFAULT 'தமிழ்நாட்டின் தொன்மையான குறும்பர் சமுதாயத்தின் கலாச்சாரம், குலதெய்வ வழிபாடு, கல்வி மற்றும் பொருளாதார முன்னேற்றத்திற்கான ஒருங்கிணைந்த டிஜிட்டல் தளம்.',
    "aboutBodyEn" TEXT NOT NULL DEFAULT 'A unified digital platform dedicated to preserving Kurumbar heritage, kuladeivam traditions, education, and community empowerment across Tamil Nadu.',
    "aboutImageUrl" TEXT NOT NULL DEFAULT '/images/realistic/temple_heritage.jpg',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);

BEGIN;

-- CreateTable
CREATE TABLE "gallery_photos" (
    "id" TEXT NOT NULL,
    "titleTa" TEXT NOT NULL,
    "titleEn" TEXT,
    "category" TEXT NOT NULL DEFAULT 'HERITAGE',
    "imageUrl" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gallery_photos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "gallery_photos_isPublished_sortOrder_idx" ON "gallery_photos"("isPublished", "sortOrder");

COMMIT;
