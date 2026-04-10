CREATE TYPE "SocialPlatform" AS ENUM ('facebook', 'tiktok', 'instagram', 'x', 'youtube', 'zalo', 'other');

CREATE TABLE "SocialAccount" (
  "id" TEXT NOT NULL,
  "kolId" TEXT NOT NULL,
  "platform" "SocialPlatform" NOT NULL,
  "handle" TEXT,
  "username" TEXT,
  "password" TEXT,
  "profileUrl" TEXT,
  "notes" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SocialAccount_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SocialAccount_kolId_platform_idx" ON "SocialAccount"("kolId", "platform");
ALTER TABLE "SocialAccount" ADD CONSTRAINT "SocialAccount_kolId_fkey" FOREIGN KEY ("kolId") REFERENCES "KOL"("id") ON DELETE CASCADE ON UPDATE CASCADE;