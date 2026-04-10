-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('admin', 'reviewer', 'editor');
CREATE TYPE "KOLCategory" AS ENUM ('news', 'economy', 'spa', 'marketing', 'other');
CREATE TYPE "KOLStatus" AS ENUM ('draft', 'active', 'paused', 'under_review', 'archived');
CREATE TYPE "LanguageCode" AS ENUM ('vi', 'ja');
CREATE TYPE "KnowledgeSourceType" AS ENUM ('url', 'pdf', 'document', 'note');
CREATE TYPE "TrustLevel" AS ENUM ('low', 'medium', 'high');
CREATE TYPE "ContentType" AS ENUM ('post', 'caption', 'script', 'idea', 'reply');
CREATE TYPE "ContentPlatform" AS ENUM ('facebook', 'tiktok', 'instagram', 'x', 'other');
CREATE TYPE "ContentStatus" AS ENUM ('draft', 'pending_review', 'approved', 'rejected', 'published');
CREATE TYPE "StatusLogEntity" AS ENUM ('kol', 'content');

-- CreateTable
CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "role" "UserRole" NOT NULL DEFAULT 'editor',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "KOL" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "avatarUrl" TEXT NOT NULL,
  "category" "KOLCategory" NOT NULL,
  "description" TEXT NOT NULL,
  "targetAudience" TEXT NOT NULL,
  "toneOfVoice" TEXT NOT NULL,
  "personalityTraits" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "allowedTopics" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "restrictedTopics" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "contentStyleGuide" TEXT NOT NULL,
  "postingFrequency" TEXT NOT NULL,
  "notes" TEXT,
  "status" "KOLStatus" NOT NULL DEFAULT 'draft',
  "isArchived" BOOLEAN NOT NULL DEFAULT false,
  "archivedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "KOL_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "KOLLanguageProfile" (
  "id" TEXT NOT NULL,
  "kolId" TEXT NOT NULL,
  "language" "LanguageCode" NOT NULL,
  "styleNotes" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "KOLLanguageProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "KnowledgeSource" (
  "id" TEXT NOT NULL,
  "kolId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "sourceType" "KnowledgeSourceType" NOT NULL,
  "reference" TEXT NOT NULL,
  "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "trustLevel" "TrustLevel" NOT NULL DEFAULT 'medium',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "lastSyncedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "KnowledgeSource_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GeneratedContent" (
  "id" TEXT NOT NULL,
  "kolId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "contentType" "ContentType" NOT NULL,
  "language" "LanguageCode" NOT NULL,
  "platform" "ContentPlatform" NOT NULL,
  "generatedText" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'draft',
  "qualityScore" INTEGER NOT NULL,
  "riskFlag" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "GeneratedContent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ContentReview" (
  "id" TEXT NOT NULL,
  "generatedContentId" TEXT NOT NULL,
  "reviewerId" TEXT,
  "reviewerName" TEXT NOT NULL,
  "reviewNote" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL,
  "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ContentReview_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StatusLog" (
  "id" TEXT NOT NULL,
  "entityType" "StatusLogEntity" NOT NULL,
  "entityId" TEXT NOT NULL,
  "kolId" TEXT,
  "contentId" TEXT,
  "previousStatus" TEXT,
  "nextStatus" TEXT NOT NULL,
  "note" TEXT,
  "actorId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StatusLog_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "KOL_slug_key" ON "KOL"("slug");
CREATE INDEX "KOL_category_status_idx" ON "KOL"("category", "status");
CREATE INDEX "KOL_updatedAt_idx" ON "KOL"("updatedAt" DESC);
CREATE UNIQUE INDEX "KOLLanguageProfile_kolId_language_key" ON "KOLLanguageProfile"("kolId", "language");
CREATE INDEX "KnowledgeSource_kolId_isActive_idx" ON "KnowledgeSource"("kolId", "isActive");
CREATE INDEX "GeneratedContent_kolId_status_idx" ON "GeneratedContent"("kolId", "status");
CREATE INDEX "GeneratedContent_language_status_idx" ON "GeneratedContent"("language", "status");
CREATE INDEX "ContentReview_generatedContentId_reviewedAt_idx" ON "ContentReview"("generatedContentId", "reviewedAt" DESC);
CREATE INDEX "StatusLog_entityType_entityId_createdAt_idx" ON "StatusLog"("entityType", "entityId", "createdAt" DESC);

-- Foreign Keys
ALTER TABLE "KOLLanguageProfile" ADD CONSTRAINT "KOLLanguageProfile_kolId_fkey" FOREIGN KEY ("kolId") REFERENCES "KOL"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KnowledgeSource" ADD CONSTRAINT "KnowledgeSource_kolId_fkey" FOREIGN KEY ("kolId") REFERENCES "KOL"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GeneratedContent" ADD CONSTRAINT "GeneratedContent_kolId_fkey" FOREIGN KEY ("kolId") REFERENCES "KOL"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContentReview" ADD CONSTRAINT "ContentReview_generatedContentId_fkey" FOREIGN KEY ("generatedContentId") REFERENCES "GeneratedContent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContentReview" ADD CONSTRAINT "ContentReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "StatusLog" ADD CONSTRAINT "StatusLog_kolId_fkey" FOREIGN KEY ("kolId") REFERENCES "KOL"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StatusLog" ADD CONSTRAINT "StatusLog_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "GeneratedContent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StatusLog" ADD CONSTRAINT "StatusLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
