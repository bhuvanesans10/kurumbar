BEGIN;

-- AlterTable
ALTER TABLE "matrimony_profiles" ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "birthTime" TEXT,
ADD COLUMN     "dosham" TEXT,
ADD COLUMN     "horoscopeDate" TEXT,
ADD COLUMN     "horoscopeFileName" TEXT,
ADD COLUMN     "horoscopeUrl" TEXT,
ADD COLUMN     "kuladeivam" TEXT,
ADD COLUMN     "lagnam" TEXT,
ADD COLUMN     "navamsamChart" JSONB,
ADD COLUMN     "rasiChart" JSONB,
ADD COLUMN     "siblings" TEXT;

COMMIT;
