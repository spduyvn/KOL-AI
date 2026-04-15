import { mkdir, writeFile } from "node:fs/promises";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isCloudinaryConfigured, uploadBufferToCloudinary } from "@/lib/cloudinary";
import { Prisma } from "@prisma/client";
import { writeAppLog } from "@/lib/file-logger";
import { getBaseUrl, runNanoBananaGeneration } from "@/lib/nano-banana";
import { prisma } from "@/lib/prisma";
import { getUploadsDir } from "@/lib/upload-storage";
import { kolImageGenerationSchema } from "@/lib/validations";
import { createKolImageAsset } from "@/services/kols";
import { buildKolImageFallbackPrompt, buildKolImagePrompt } from "@/utils/promptBuilder";

type KolImageProfile = {
  persona?: {
    name?: { vi?: string };
  };
  appearance?: {
    description?: string;
    signature?: string[];
  };
};

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const input = kolImageGenerationSchema.parse(body);

    const kol = await prisma.kOL.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        baseImageUrl: true,
        profile: true
      }
    });

    if (!kol) {
      return NextResponse.json({ message: "Khong tim thay KOL" }, { status: 404 });
    }

    const profile = (kol.profile ?? {}) as KolImageProfile;
    const appearance = profile.appearance ?? {};
    const finalPrompt = buildKolImagePrompt({
      kolName: profile.persona?.name?.vi ?? kol.name,
      identityDescription: typeof appearance.description === "string" ? appearance.description : "",
      signatureTraits: Array.isArray(appearance.signature) ? appearance.signature : [],
      prompt: input.prompt,
      outfitPreset: input.outfitPreset,
      framing: input.framing,
      background: input.background,
      pose: input.pose,
      lighting: input.lighting,
      visualStyle: input.visualStyle
    });

    const requestLog = {
      kolId: kol.id,
      kolName: profile.persona?.name?.vi ?? kol.name,
      baseImageUrl: kol.baseImageUrl,
      input,
      finalPrompt
    };

    console.info("[KOL_IMAGE_GENERATE_REQUEST]", requestLog);
    await writeAppLog("kol-image-generate", {
      event: "request",
      ...requestLog
    });

    const baseImageUrl = await ensurePublicBaseImageUrl(kol.id, kol.baseImageUrl);
    let usedPrompt = finalPrompt;
    let result;

    try {
      result = await runNanoBananaGeneration({
        prompt: finalPrompt,
        quality: input.quality,
        format: input.format,
        imageUrls: [baseImageUrl]
      });
    } catch (error) {
      if (!shouldRetryWithFallbackPrompt(error)) {
        throw error;
      }

      const fallbackPrompt = buildKolImageFallbackPrompt({
        kolName: profile.persona?.name?.vi ?? kol.name,
        outfitPreset: input.outfitPreset,
        framing: input.framing,
        background: input.background,
        pose: input.pose,
        lighting: input.lighting,
        visualStyle: input.visualStyle,
        prompt: input.prompt
      });

      console.warn("[KOL_IMAGE_GENERATE_RETRY_FALLBACK_PROMPT]", {
        kolId: kol.id,
        originalPrompt: finalPrompt,
        fallbackPrompt
      });
      await writeAppLog("kol-image-generate", {
        event: "retry_with_fallback_prompt",
        kolId: kol.id,
        originalPrompt: finalPrompt,
        fallbackPrompt
      });

      usedPrompt = fallbackPrompt;
      result = await runNanoBananaGeneration({
        prompt: fallbackPrompt,
        quality: input.quality,
        format: input.format,
        imageUrls: [baseImageUrl]
      });
    }

    const storedImageUrl = await persistRemoteImage(result.url, result.format);
    const asset = await createKolImageAsset(
      kol.id,
      input,
      { ...result, url: storedImageUrl },
      { finalPrompt: usedPrompt }
    );

    await writeAppLog("kol-image-generate", {
      event: "success",
      kolId: kol.id,
      kolName: profile.persona?.name?.vi ?? kol.name,
      finalPrompt: usedPrompt,
      providerTaskId: result.taskId,
      generatedUrl: result.url,
      storedImageUrl,
      assetId: asset?.id ?? null
    });

    return NextResponse.json(
      {
        asset,
        generated: {
          ...result,
          url: storedImageUrl
        }
      },
      { status: 201 }
    );
  } catch (error) {
    const errorLog = {
      message: error instanceof Error ? error.message : "Unknown error",
      error
    };

    console.error("[KOL_IMAGE_GENERATE_ERROR]", errorLog);
    await writeAppLog("kol-image-generate", {
      event: "error",
      message: errorLog.message,
      error: serializeError(error)
    }, "error");
    return handleApiError(error);
  }
}

function handleApiError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return NextResponse.json(
      { message: "Yeu cau co so du lieu that bai", code: error.code },
      { status: 400 }
    );
  }

  if (error instanceof Error && error.name === "ZodError") {
    return NextResponse.json({ message: "Du lieu gui len khong hop le", error }, { status: 422 });
  }

  return NextResponse.json(
    { message: error instanceof Error ? error.message : "Loi may chu khong xac dinh" },
    { status: 500 }
  );
}

function toAbsoluteUrl(url: string) {
  return url.startsWith("http") ? url : `${getBaseUrl()}${url}`;
}

async function persistRemoteImage(url: string, format: string) {
  if (isCloudinaryConfigured()) {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Unable to download generated image.");
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    return uploadBufferToCloudinary(buffer, {
      fileName: `generated-${Date.now()}`
    });
  }

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Unable to download generated image.");
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const extension = extname(new URL(url).pathname) || `.${format}`;
  const uploadsDir = getUploadsDir();
  const fileName = `${Date.now()}-${randomUUID()}${extension}`;

  await mkdir(uploadsDir, { recursive: true });
  await writeFile(join(uploadsDir, fileName), buffer);

  return `/uploads/${fileName}`;
}

function serializeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack ?? null
    };
  }

  return error;
}

function shouldRetryWithFallbackPrompt(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    message.includes("gemini could not generate an image") ||
    message.includes("different prompt") ||
    message.includes("generation failed")
  );
}

async function ensurePublicBaseImageUrl(kolId: string, rawUrl: string) {
  const url = toAbsoluteUrl(rawUrl);

  if (isPubliclyReachableUrl(url)) {
    return url;
  }

  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Base image URL is not publicly reachable by Nano Banana. Configure Cloudinary or set NEXT_PUBLIC_APP_URL to a public domain."
    );
  }

  const localFilePath = resolveLocalUploadPath(rawUrl);
  const buffer = await readFile(localFilePath);
  const cloudinaryUrl = await uploadBufferToCloudinary(buffer, {
    fileName: `kol-base-${kolId}-${Date.now()}`
  });

  await prisma.kOL.update({
    where: { id: kolId },
    data: {
      baseImageUrl: cloudinaryUrl
    }
  });

  await writeAppLog("kol-image-generate", {
    event: "base_image_mirrored_to_cloudinary",
    kolId,
    originalUrl: rawUrl,
    cloudinaryUrl
  });

  return cloudinaryUrl;
}

function isPubliclyReachableUrl(url: string) {
  let hostname = "";

  try {
    hostname = new URL(url).hostname.toLowerCase();
  } catch {
    throw new Error(`Invalid base image URL: ${url}`);
  }

  const blockedHosts = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);

  return !(blockedHosts.has(hostname) || hostname.endsWith(".local"));
}

function resolveLocalUploadPath(url: string) {
  if (!url.startsWith("/uploads/")) {
    throw new Error(`Cannot mirror non-local upload URL to Cloudinary: ${url}`);
  }

  const relativePath = url.replace(/^\/+/, "").replace(/\//g, "\\");
  return join(process.cwd(), relativePath);
}
