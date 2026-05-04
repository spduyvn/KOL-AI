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

export type ImageToVideoMode = "standard" | "pro" | "fast";
export type ImageToVideoAspectRatio = "16:9" | "9:16" | "1:1";

export type ImageToVideoSubmitInput = {
  image?: File;
  prompt: string;
  negative_prompt?: string;
  model_name: string;
  duration: number;
  mode: ImageToVideoMode;
  cfg_scale: number;
  aspect_ratio: ImageToVideoAspectRatio;
  save_to_kol?: boolean;
  kol_id?: string;
  source_image_id?: string;
};

export type ImageToVideoJobStatus = {
  job_id: string;
  status: "processing" | "done" | "failed";
  generated_video?: string | null;
  thumbnail_url?: string | null;
  error_message?: string | null;
  provider_task_id?: string | null;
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

export async function createImageToVideoJob(input: ImageToVideoSubmitInput): Promise<{ job_id: string; status: string }> {
  const payload = new FormData();

  if (input.image) {
    payload.append("image", input.image);
  }

  payload.append("prompt", input.prompt);
  payload.append("negative_prompt", input.negative_prompt || "");
  payload.append("model_name", input.model_name);
  payload.append("duration", String(input.duration));
  payload.append("mode", input.mode);
  payload.append("cfg_scale", String(input.cfg_scale));
  payload.append("aspect_ratio", input.aspect_ratio);
  payload.append("save_to_kol", String(Boolean(input.save_to_kol)));

  if (input.kol_id) {
    payload.append("kol_id", input.kol_id);
  }

  if (input.source_image_id) {
    payload.append("source_image_id", input.source_image_id);
  }

  const response = await fetch("/api/image-to-video", {
    method: "POST",
    body: payload
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to create image-to-video job.");
  }

  return data;
}

export async function getImageToVideoJobStatus(jobId: string): Promise<ImageToVideoJobStatus> {
  const response = await fetch(`/api/video-status/${jobId}`, {
    method: "GET"
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to fetch video generation status.");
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
