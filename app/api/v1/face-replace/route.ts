import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isCloudinaryConfigured, uploadBufferToCloudinary } from "@/lib/cloudinary";
import { runNanoBananaGeneration } from "@/lib/nano-banana";
import { getUploadsDir } from "@/lib/upload-storage";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const frameImage = formData.get("frame_image");
    const targetFaceImage = formData.get("target_face_image");
    const quality = formData.get("quality");
    const format = formData.get("format");

    if (!(frameImage instanceof File) || frameImage.size === 0) {
      return NextResponse.json({ message: "Frame image is required." }, { status: 400 });
    }

    if (!(targetFaceImage instanceof File) || targetFaceImage.size === 0) {
      return NextResponse.json({ message: "Target face image is required." }, { status: 400 });
    }

    if (!isImageQuality(quality) || !isImageFormat(format)) {
      return NextResponse.json({ message: "Invalid quality or format option." }, { status: 400 });
    }

    const imageUrls = await uploadImageFiles([frameImage, targetFaceImage]);
    const result = await runNanoBananaGeneration({
      prompt: buildFaceReplacePrompt(),
      quality,
      format,
      imageUrls,
      selectedModel: "nano-banana2",
      style: "face_replace_preserve_background"
    });

    const storedImageUrl = await persistRemoteImage(result.url, result.format);

    return NextResponse.json({
      url: storedImageUrl,
      format: result.format,
      taskId: result.taskId
    });
  } catch (error) {
    console.error("Face replace error:", error);

    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Unexpected face replace error."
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

async function uploadImageFiles(files: File[]) {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const urls: string[] = [];

  for (const file of files) {
    const uploadFormData = new FormData();
    uploadFormData.append("file", file);

    const response = await fetch(`${baseUrl}/api/uploads`, {
      method: "POST",
      body: uploadFormData
    });

    const result = await response.json();

    if (!response.ok || typeof result.url !== "string") {
      throw new Error(result.message ?? "Unable to upload source image.");
    }

    urls.push(result.url.startsWith("http") ? result.url : `${baseUrl}${result.url}`);
  }

  return urls;
}

async function persistRemoteImage(url: string, format: string) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Unable to download generated image.");
  }

  const buffer = Buffer.from(await response.arrayBuffer());

  if (isCloudinaryConfigured()) {
    return uploadBufferToCloudinary(buffer, {
      fileName: `face-replace-${Date.now()}`
    });
  }

  const uploadsDir = getUploadsDir();
  const extension = extname(new URL(url).pathname) || `.${format}`;
  const fileName = `${Date.now()}-${randomUUID()}${extension}`;

  await mkdir(uploadsDir, { recursive: true });
  await writeFile(join(uploadsDir, fileName), buffer);

  return `/uploads/${fileName}`;
}

function buildFaceReplacePrompt() {
  return "Image 2 is posing and expression like image 1. Keep face and hair of image 2.";
}
