import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { isCloudinaryConfigured, uploadBufferToCloudinary } from "@/lib/cloudinary";
import { getBaseUrl, runNanoBananaGeneration } from "@/lib/nano-banana";
import { prisma } from "@/lib/prisma";
import { getUploadsDir } from "@/lib/upload-storage";
import { PRODUCT_TYPES } from "@/lib/constants";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const prompt = formData.get("prompt");
    const quality = formData.get("quality");
    const format = formData.get("format") ?? formData.get("output_format");
    const selectedModel = formData.get("selectedModel");
    const characterImage = formData.get("character_image");
    const productImage = formData.get("product_image");
    const productType = formData.get("product_type");
    const userPrompt = formData.get("user_prompt");
    const kolId = formData.get("kol_id");

    if (!(characterImage instanceof File) || characterImage.size === 0) {
      return NextResponse.json({ message: "Character image is required." }, { status: 400 });
    }

    if (!(productImage instanceof File) || productImage.size === 0) {
      return NextResponse.json({ message: "Product image is required." }, { status: 400 });
    }

    if (typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json({ message: "Prompt is required." }, { status: 400 });
    }

    if (!isImageFormat(format)) {
      return NextResponse.json({ message: "Invalid format option." }, { status: 400 });
    }

    if (!isImageQuality(quality)) {
      return NextResponse.json({ message: "Invalid quality option." }, { status: 400 });
    }

    if (!isProductType(productType)) {
      return NextResponse.json({ message: "Invalid product type." }, { status: 400 });
    }

    const imageUrls = await uploadImageFiles([characterImage, productImage]);
    const result = await runNanoBananaGeneration({
      prompt,
      quality,
      format,
      imageUrls,
      selectedModel: typeof selectedModel === "string" ? selectedModel : "nano-banana2",
      style: null
    });

    const storedImageUrl = await persistRemoteImage(result.url, result.format);
    let assetId: string | undefined;

    if (typeof kolId === "string" && kolId.trim()) {
      const kol = await prisma.kOL.findUnique({
        where: { id: kolId },
        select: { id: true }
      });

      if (!kol) {
        return NextResponse.json({ message: "KOL not found." }, { status: 404 });
      }

      const asset = await prisma.kOLImageAsset.create({
        data: {
          kolId: kol.id,
          imageUrl: storedImageUrl,
          prompt: typeof userPrompt === "string" && userPrompt.trim() ? userPrompt.trim() : prompt,
          finalPrompt: prompt,
          outfitPreset: "custom",
          framing: "half_body",
          background: productType,
          pose: null,
          lighting: null,
          visualStyle: `product-application:${productType}`,
          quality,
          format,
          providerTaskId: result.taskId
        }
      });

      assetId = asset.id;
    }

    return NextResponse.json({
      url: storedImageUrl,
      format: result.format,
      taskId: result.taskId,
      assetId,
      kolId: typeof kolId === "string" && kolId.trim() ? kolId : undefined
    });
  } catch (error) {
    console.error("Apply product generation error:", error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return NextResponse.json(
        { message: "Database request failed.", code: error.code },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Unexpected apply product error."
      },
      { status: 500 }
    );
  }
}

function isImageFormat(value: FormDataEntryValue | null): value is "jpg" | "png" {
  return value === "jpg" || value === "png";
}

function isImageQuality(value: FormDataEntryValue | null): value is "low" | "medium" | "high" {
  return value === "low" || value === "medium" || value === "high";
}

function isProductType(value: FormDataEntryValue | null): value is (typeof PRODUCT_TYPES)[number] {
  return typeof value === "string" && PRODUCT_TYPES.includes(value as (typeof PRODUCT_TYPES)[number]);
}

async function uploadImageFiles(files: File[]) {
  const urls: string[] = [];

  for (const file of files) {
    const uploadFormData = new FormData();
    uploadFormData.append("file", file);

    const response = await fetch(`${getBaseUrl()}/api/uploads`, {
      method: "POST",
      body: uploadFormData
    });

    const result = await response.json();

    if (!response.ok || typeof result.url !== "string") {
      throw new Error(result.message ?? "Unable to upload source image.");
    }

    urls.push(result.url.startsWith("http") ? result.url : `${getBaseUrl()}${result.url}`);
  }

  return urls;
}

async function persistRemoteImage(url: string, format: string) {
  if (isCloudinaryConfigured()) {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Unable to download generated image.");
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    return uploadBufferToCloudinary(buffer, {
      fileName: `product-apply-${Date.now()}`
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
