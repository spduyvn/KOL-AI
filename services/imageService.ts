import type {
  GeneratedImageResult,
  ImageFormat,
  ImageQuality,
  MergeStyle,
  ProductType
} from "@/utils/promptBuilder";
import { buildApplyProductPrompt, buildMergeCharacterOutfitPrompt } from "@/utils/promptBuilder";

type GenerateImageInput = {
  prompt: string;
  quality: ImageQuality;
  format: ImageFormat;
  reference_image?: File;
};

type GenerateAIStudioImagesInput = {
  prompt: string;
  number_of_images: number;
  image_size?: string;
  quality?: ImageQuality;
  kolId?: string;
};

type MergeCharacterWithOutfitInput = {
  character_image: File;
  outfit_image: File;
  quality: ImageQuality;
  format: ImageFormat;
  style?: MergeStyle;
};

type ApplyProductToCharacterInput = {
  character_image: File;
  product_image: File;
  product_type: ProductType;
  quality: ImageQuality;
  format: ImageFormat;
  prompt?: string;
  kolId?: string;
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

export async function generateAIStudioImages({
  prompt,
  number_of_images,
  image_size,
  quality,
  kolId
}: GenerateAIStudioImagesInput): Promise<{
  prompt: string;
  images: Array<{ id: string; imageUrl: string; prompt: string; createdAt: string }>;
}> {
  const response = await fetch("/api/ai/generate-image", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      prompt,
      number_of_images,
      image_size,
      quality,
      kolId
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to generate AI Studio images.");
  }

  return data;
}

export async function getAIStudioHistory({
  kolId,
  take = 60
}: {
  kolId?: string;
  take?: number;
} = {}): Promise<Array<{ id: string; imageUrl: string; prompt: string; createdAt: string }>> {
  const searchParams = new URLSearchParams();

  if (kolId) {
    searchParams.set("kolId", kolId);
  }

  searchParams.set("take", String(take));

  const response = await fetch(`/api/ai/generate-image?${searchParams.toString()}`, {
    method: "GET"
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to load AI Studio history.");
  }

  return Array.isArray(data.items) ? data.items : [];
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

export async function applyProductToCharacter({
  character_image,
  product_image,
  product_type,
  quality,
  format,
  prompt,
  kolId
}: ApplyProductToCharacterInput): Promise<GeneratedImageResult & { assetId?: string; kolId?: string }> {
  const payload = new FormData();
  payload.append("prompt", buildApplyProductPrompt({ productType: product_type, userPrompt: prompt }));
  payload.append("quality", quality);
  payload.append("format", format);
  payload.append("output_format", format);
  payload.append("selectedModel", "nano-banana2");
  payload.append("product_type", product_type);
  payload.append("character_image", character_image);
  payload.append("product_image", product_image);

  if (prompt?.trim()) {
    payload.append("user_prompt", prompt.trim());
  }

  if (kolId) {
    payload.append("kol_id", kolId);
  }

  const response = await fetch("/api/v1/apply-product", {
    method: "POST",
    body: payload
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to apply product to character.");
  }

  return data;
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
