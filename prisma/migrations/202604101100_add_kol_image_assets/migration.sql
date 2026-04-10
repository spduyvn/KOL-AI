CREATE TYPE "KOLImageAssetType" AS ENUM ('generated');
CREATE TYPE "KOLImageOutfitPreset" AS ENUM ('casual', 'office', 'gym', 'dress', 'seasonal_fashion', 'custom');
CREATE TYPE "KOLImageFraming" AS ENUM ('full_body', 'half_body', 'close_up_portrait');

ALTER TABLE "KOL" ADD COLUMN "baseImageUrl" TEXT;
UPDATE "KOL" SET "baseImageUrl" = "avatarUrl" WHERE "baseImageUrl" IS NULL;
ALTER TABLE "KOL" ALTER COLUMN "baseImageUrl" SET NOT NULL;

CREATE TABLE "KOLImageAsset" (
    "id" TEXT NOT NULL,
    "kolId" TEXT NOT NULL,
    "type" "KOLImageAssetType" NOT NULL DEFAULT 'generated',
    "imageUrl" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "finalPrompt" TEXT NOT NULL,
    "outfitPreset" "KOLImageOutfitPreset" NOT NULL DEFAULT 'custom',
    "framing" "KOLImageFraming" NOT NULL,
    "background" TEXT,
    "pose" TEXT,
    "lighting" TEXT,
    "visualStyle" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'nano-banana2',
    "providerTaskId" TEXT,
    "quality" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KOLImageAsset_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "KOLImageAsset_kolId_createdAt_idx" ON "KOLImageAsset"("kolId", "createdAt" DESC);

ALTER TABLE "KOLImageAsset" ADD CONSTRAINT "KOLImageAsset_kolId_fkey" FOREIGN KEY ("kolId") REFERENCES "KOL"("id") ON DELETE CASCADE ON UPDATE CASCADE;
