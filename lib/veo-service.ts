type VeoAspectRatio = "16:9" | "9:16" | "1:1";

type VeoModel =
  | "veo2-fast"
  | "veo2"
  | "veo2-pro"
  | "veo3-fast"
  | "veo3"
  | "veo3-pro"
  | "veo3.1-fast"
  | "veo3.1"
  | "veo3.1-pro";

type GenerateVideoInput = {
  prompt: string;
  model: VeoModel;
  images?: string[];
  enhancePrompt?: boolean;
  enableUpsample?: boolean;
  aspectRatio?: VeoAspectRatio;
};

type GenerateVideoResult = {
  videoId: string;
  status: "processing";
  raw: unknown;
  endpoint: string;
};

type VideoStatusResult = {
  status: "processing" | "completed" | "failed";
  videoUrl?: string;
  errorMessage?: string;
  raw: unknown;
  endpoint: string;
};

const DEFAULT_VIDEO_API_BASE_URL = "https://api.shopaikey.com";

export class VeoService {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor() {
    this.apiKey = process.env.SHOPAIKEY_API_KEY || "";
    this.baseUrl = (process.env.SHOPAIKEY_VIDEO_API_BASE_URL || DEFAULT_VIDEO_API_BASE_URL).replace(/\/$/, "");
  }

  assertConfigured() {
    if (!this.apiKey) {
      throw new Error("SHOPAIKEY_API_KEY is not configured.");
    }
  }

  async generateVideo(input: GenerateVideoInput): Promise<GenerateVideoResult> {
    this.assertConfigured();

    const endpoint = `${this.baseUrl}/google/video/generations`;
    const payload: Record<string, unknown> = {
      prompt: input.prompt.slice(0, 500),
      model: input.model,
      enhance_prompt: input.enhancePrompt ?? true,
      enable_upsample: input.enableUpsample ?? true,
      aspect_ratio: input.aspectRatio ?? "16:9"
    };

    if (input.images?.length) {
      payload.images = input.images;
    }

    const response = await this.requestWithRetry(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`
      },
      body: JSON.stringify(payload)
    });

    const videoId =
      asString(getPath(response, "taskId")) ||
      asString(getPath(response, "task_id")) ||
      asString(getPath(response, "id")) ||
      asString(getPath(response, "data.taskId")) ||
      asString(getPath(response, "data.task_id"));

    if (!videoId) {
      throw new Error("Veo create succeeded but did not return taskId.");
    }

    return {
      videoId,
      status: "processing",
      raw: response,
      endpoint
    };
  }

  async getVideoStatus(videoId: string): Promise<VideoStatusResult> {
    this.assertConfigured();

    const endpoint = `${this.baseUrl}/google/video/generations/${encodeURIComponent(videoId)}`;
    const response = await this.requestJson(endpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${this.apiKey}`
      }
    });

    const statusRaw =
      asString(getPath(response, "status")) ||
      asString(getPath(response, "data.status")) ||
      "processing";
    const status = normalizeStatus(statusRaw);
    const videoUrl =
      asString(getPath(response, "video_url")) ||
      asString(getPath(response, "videoUrl")) ||
      asString(getPath(response, "data.video_url")) ||
      asString(getPath(response, "data.videoUrl")) ||
      asString(getPath(response, "result.video_url")) ||
      asString(getPath(response, "result.videoUrl")) ||
      undefined;
    const errorMessage =
      asString(getPath(response, "message")) ||
      asString(getPath(response, "error")) ||
      asString(getPath(response, "error.message")) ||
      undefined;

    if (status === "completed" && videoUrl) {
      return {
        status: "completed",
        videoUrl,
        raw: response,
        endpoint
      };
    }

    if (status === "failed") {
      return {
        status: "failed",
        errorMessage: errorMessage || "Veo job failed.",
        raw: response,
        endpoint
      };
    }

    return {
      status: "processing",
      raw: response,
      endpoint
    };
  }

  private async requestWithRetry(url: string, init: RequestInit, retries = 2) {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        return await this.requestJson(url, init);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error("Unknown Veo request error.");
        if (!isRetryableError(lastError) || attempt === retries) {
          throw lastError;
        }
      }
    }

    throw lastError ?? new Error("Veo request failed.");
  }

  private async requestJson(url: string, init: RequestInit) {
    const response = await fetch(url, init);
    const rawText = await response.text().catch(() => "");
    const json = parseJson(rawText);

    if (!response.ok) {
      const providerMessage =
        asString(getPath(json, "error.message")) ||
        asString(getPath(json, "message")) ||
        rawText ||
        "Unknown Veo provider error.";

      if (response.status === 400) {
        throw new Error(`Veo invalid payload (400): ${providerMessage}`);
      }

      if (response.status === 401) {
        throw new Error(`Veo invalid API key (401): ${providerMessage}`);
      }

      if (response.status >= 500) {
        throw new Error(`Veo server error (${response.status}): ${providerMessage}`);
      }

      throw new Error(`Veo request failed (${response.status}): ${providerMessage}`);
    }

    return json ?? {};
  }
}

export function mapModeToVeoModel(mode: string): VeoModel {
  switch (mode) {
    case "fast":
      return "veo3-fast";
    case "standard":
      return "veo3";
    case "pro":
      return "veo3-pro";
    default:
      return "veo3-fast";
  }
}

function normalizeStatus(value: string) {
  const normalized = value.toLowerCase();

  if (["completed", "done", "success", "succeeded"].includes(normalized)) {
    return "completed";
  }

  if (["failed", "error", "rejected", "canceled", "cancelled"].includes(normalized)) {
    return "failed";
  }

  return "processing";
}

function parseJson(rawText: string) {
  if (!rawText.trim()) {
    return null;
  }

  try {
    return JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function getPath(payload: Record<string, unknown> | null, path: string): unknown {
  if (!payload) {
    return undefined;
  }

  return path.split(".").reduce<unknown>((current, key) => {
    if (!current || typeof current !== "object") {
      return undefined;
    }

    if (Array.isArray(current)) {
      const index = Number(key);
      if (!Number.isInteger(index)) {
        return undefined;
      }

      return current[index];
    }

    return (current as Record<string, unknown>)[key];
  }, payload);
}

function asString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isRetryableError(error: Error) {
  const message = error.message.toLowerCase();
  return message.includes("server error (5") || message.includes("fetch failed");
}
