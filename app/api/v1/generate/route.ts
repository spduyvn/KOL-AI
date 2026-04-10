import { NextResponse } from "next/server";
import type { ImageFormat, ImageQuality } from "@/utils/promptBuilder";
import { getBaseUrl, runNanoBananaGeneration } from "@/lib/nano-banana";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const prompt = formData.get("prompt");
    const quality = formData.get("quality");
    const format = formData.get("format") ?? formData.get("output_format");
    const referenceImage = formData.get("reference_image");
    const selectedModel = formData.get("selectedModel");
    const style = formData.get("style");
    const uploadedImages = formData
      .getAll("images")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json({ message: "Prompt is required." }, { status: 400 });
    }

    if (!isImageFormat(format)) {
      return NextResponse.json({ message: "Invalid format option." }, { status: 400 });
    }

    if (!isImageQuality(quality)) {
      return NextResponse.json({ message: "Invalid quality option." }, { status: 400 });
    }

    const imageFiles = uploadedImages.length
      ? uploadedImages
      : referenceImage instanceof File
        ? [referenceImage]
        : [];
    const imageUrls = imageFiles.length ? await uploadImageFiles(imageFiles) : [];

    const result = await runNanoBananaGeneration({
      prompt,
      quality,
      format,
      imageUrls,
      selectedModel: typeof selectedModel === "string" ? selectedModel : null,
      style: typeof style === "string" ? style : null
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Nano Banana generate error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Unexpected image generation error."
      },
      { status: 500 }
    );
  }
}

function isImageFormat(value: FormDataEntryValue | null): value is ImageFormat {
  return value === "jpg" || value === "png";
}

function isImageQuality(value: FormDataEntryValue | null): value is ImageQuality {
  return value === "low" || value === "medium" || value === "high";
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
