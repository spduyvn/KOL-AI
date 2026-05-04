-- CreateEnum
CREATE TYPE "ImageToVideoMode" AS ENUM ('standard', 'pro', 'fast');

-- CreateEnum
CREATE TYPE "VideoGenerationStatus" AS ENUM ('processing', 'done', 'failed');

-- AlterTable
ALTER TABLE "KOL"
ADD COLUMN "defaultPrompt" TEXT,
ADD COLUMN "defaultNegativePrompt" TEXT;

-- CreateTable
CREATE TABLE "KOLVideoAsset" (
    "id" TEXT NOT NULL,
    "kolId" TEXT NOT NULL,
    "sourceImageId" TEXT,
    "videoUrl" TEXT NOT NULL,
    "thumbnailUrl" TEXT,
    "prompt" TEXT NOT NULL,
    "negativePrompt" TEXT,
    "modelName" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "mode" "ImageToVideoMode" NOT NULL,
    "cfgScale" DOUBLE PRECISION NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'kling',
    "providerTaskId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KOLVideoAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VideoGenerationJob" (
    "id" TEXT NOT NULL,
    "kolId" TEXT,
    "sourceImageId" TEXT,
    "sourceImageUrl" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "negativePrompt" TEXT,
    "modelName" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "mode" "ImageToVideoMode" NOT NULL,
    "cfgScale" DOUBLE PRECISION NOT NULL,
    "saveToKol" BOOLEAN NOT NULL DEFAULT false,
    "status" "VideoGenerationStatus" NOT NULL DEFAULT 'processing',
    "generatedVideo" TEXT,
    "thumbnailUrl" TEXT,
    "providerTaskId" TEXT,
    "providerPayload" JSONB,
    "errorMessage" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VideoGenerationJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "KOLVideoAsset_kolId_createdAt_idx" ON "KOLVideoAsset"("kolId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "KOLVideoAsset_sourceImageId_createdAt_idx" ON "KOLVideoAsset"("sourceImageId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "VideoGenerationJob_status_createdAt_idx" ON "VideoGenerationJob"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "VideoGenerationJob_kolId_createdAt_idx" ON "VideoGenerationJob"("kolId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "KOLVideoAsset" ADD CONSTRAINT "KOLVideoAsset_kolId_fkey" FOREIGN KEY ("kolId") REFERENCES "KOL"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KOLVideoAsset" ADD CONSTRAINT "KOLVideoAsset_sourceImageId_fkey" FOREIGN KEY ("sourceImageId") REFERENCES "KOLImageAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoGenerationJob" ADD CONSTRAINT "VideoGenerationJob_kolId_fkey" FOREIGN KEY ("kolId") REFERENCES "KOL"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoGenerationJob" ADD CONSTRAINT "VideoGenerationJob_sourceImageId_fkey" FOREIGN KEY ("sourceImageId") REFERENCES "KOLImageAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
