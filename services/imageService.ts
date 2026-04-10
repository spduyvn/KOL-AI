import type {
  GeneratedImageResult,
  ImageFormat,
  ImageQuality,
  MergeStyle
} from "@/utils/promptBuilder";
import { buildMergeCharacterOutfitPrompt } from "@/utils/promptBuilder";

type GenerateImageInput = {
  prompt: string;
  quality: ImageQuality;
  format: ImageFormat;
  reference_image?: File;
};

type MergeCharacterWithOutfitInput = {
  character_image: File;
  outfit_image: File;
  quality: ImageQuality;
  format: ImageFormat;
  style?: MergeStyle;
};

export async function generateImage({
  prompt,
  quality,
  format,
  reference_image
}: GenerateImageInput): Promise<GeneratedImageResult> {
  const payload = new FormData();
  payload.append("prompt", prompt);
  payload.append("quality", quality);
  payload.append("format", format);
  payload.append("output_format", format);

  if (reference_image) {
    payload.append("reference_image", reference_image);
  }

  return submitImageRequest(payload);
}

export async function mergeCharacterWithOutfit({
  character_image,
  outfit_image,
  quality,
  format,
  style
}: MergeCharacterWithOutfitInput): Promise<GeneratedImageResult> {
  const payload = new FormData();
  payload.append("prompt", buildMergeCharacterOutfitPrompt(style));
  payload.append("quality", quality);
  payload.append("format", format);
  payload.append("output_format", format);
  payload.append("selectedModel", "nano-banana2");
  payload.append("images", character_image);
  payload.append("images", outfit_image);

  if (style) {
    payload.append("style", style);
  }

  return submitImageRequest(payload);
}

async function submitImageRequest(payload: FormData): Promise<GeneratedImageResult> {
  const response = await fetch("/api/v1/generate", {
    method: "POST",
    body: payload
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to generate image.");
  }

  return data;
}
