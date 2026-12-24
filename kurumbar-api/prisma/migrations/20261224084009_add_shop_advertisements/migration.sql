BEGIN;

-- CreateEnum
CREATE TYPE "AdvertisementStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "shop_advertisements" (
    "id" TEXT NOT NULL,
    "shopName" TEXT NOT NULL,
    "businessType" TEXT NOT NULL,
    "businessDescription" TEXT NOT NULL,
    "shopLocation" TEXT NOT NULL,
    "shopAddress" TEXT NOT NULL,
    "mobileNumber" TEXT NOT NULL,
    "websiteUrl" TEXT,
    "photos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "AdvertisementStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shop_advertisements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "shop_advertisements_status_idx" ON "shop_advertisements"("status");

-- CreateIndex
CREATE INDEX "shop_advertisements_shopLocation_idx" ON "shop_advertisements"("shopLocation");

COMMIT;
