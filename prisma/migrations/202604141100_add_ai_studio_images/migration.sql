CREATE TABLE "AIStudioImage" (
  "id" TEXT NOT NULL,
  "kolId" TEXT,
  "prompt" TEXT NOT NULL,
  "imageUrl" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'nano-banana2',
  "providerTaskId" TEXT,
  "numberOfImages" INTEGER NOT NULL DEFAULT 1,
  "imageSize" TEXT,
  "quality" TEXT NOT NULL,
  "format" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "AIStudioImage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AIStudioImage_kolId_createdAt_idx" ON "AIStudioImage"("kolId", "createdAt" DESC);

ALTER TABLE "AIStudioImage"
ADD CONSTRAINT "AIStudioImage_kolId_fkey"
FOREIGN KEY ("kolId") REFERENCES "KOL"("id") ON DELETE SET NULL ON UPDATE CASCADE;
