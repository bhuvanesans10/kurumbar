BEGIN;

-- CreateTable
CREATE TABLE "otp_challenges" (
    "id" TEXT NOT NULL,
    "storeKey" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "otpHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "resendAllowedAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id")
);

BEGIN;

-- CreateTable
CREATE TABLE "otp_daily_quotas" (
    "mobile" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "resetAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "otp_daily_quotas_pkey" PRIMARY KEY ("mobile")
);

BEGIN;

-- CreateTable
CREATE TABLE "otp_consumed_tokens" (
    "jti" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_consumed_tokens_pkey" PRIMARY KEY ("jti")
);

-- CreateIndex
CREATE UNIQUE INDEX "otp_challenges_storeKey_key" ON "otp_challenges"("storeKey");

-- CreateIndex
CREATE INDEX "otp_challenges_mobile_idx" ON "otp_challenges"("mobile");

-- CreateIndex
CREATE INDEX "otp_challenges_expiresAt_idx" ON "otp_challenges"("expiresAt");

-- CreateIndex
CREATE INDEX "otp_daily_quotas_resetAt_idx" ON "otp_daily_quotas"("resetAt");

-- CreateIndex
CREATE INDEX "otp_consumed_tokens_expiresAt_idx" ON "otp_consumed_tokens"("expiresAt");

COMMIT;
