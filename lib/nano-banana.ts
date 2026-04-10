import type { ImageFormat, ImageQuality } from "@/utils/promptBuilder";
import { writeAppLog } from "@/lib/file-logger";

type GenerateTaskResponse = {
  code?: number;
  msg?: string;
  message?: string;
  data?: {
    taskId?: string;
  };
};

type TaskDetailsResponse = {
  code?: number;
  msg?: string;
  message?: string;
  data?: {
    taskId?: string;
    successFlag?: number;
    errorCode?: number;
    errorMessage?: string;
    response?: {
      originImageUrl?: string;
      resultImageUrl?: string;
    };
  };
};

const POLL_INTERVAL_MS = 3000;
const MAX_WAIT_MS = 5 * 60 * 1000;

export async function runNanoBananaGeneration({
  prompt,
  quality,
  format,
  imageUrls = [],
  selectedModel,
  style
}: {
  prompt: string;
  quality: ImageQuality;
  format: ImageFormat;
  imageUrls?: string[];
  selectedModel?: string | null;
  style?: string | null;
}) {
  const apiKey = process.env.NANO_BANANA_API_KEY;

  if (!apiKey) {
    throw new Error("NANO_BANANA_API_KEY is not configured on the server.");
  }

  const startLog = {
    prompt,
    quality,
    format,
    imageUrls,
    selectedModel: selectedModel || "nano-banana2",
    style: style || null
  };

  console.info("[NANO_BANANA_GENERATE_START]", startLog);
  await writeAppLog("nano-banana", {
    event: "generate_start",
    ...startLog
  });

  const generateResponse = await fetch(getGenerateUrl(), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      prompt: prompt.trim(),
      numImages: 1,
      type: imageUrls.length ? "IMAGETOIAMGE" : "TEXTTOIAMGE",
      imageUrls: imageUrls.length ? imageUrls : undefined,
      callBackUrl: getCallbackUrl(),
      metadata: {
        quality,
        outputFormat: format,
        selectedModel: selectedModel || "nano-banana2",
        style: style || null
      }
    })
  });

  const generateData = (await generateResponse.json().catch(() => null)) as GenerateTaskResponse | null;

  if (!generateResponse.ok || generateData?.code !== 200 || !generateData.data?.taskId) {
    console.error("NanoBanana generate task failed", {
      status: generateResponse.status,
      generateData,
      prompt
    });

    await writeAppLog(
      "nano-banana",
      {
        event: "generate_task_failed",
        status: generateResponse.status,
        generateData,
        prompt
      },
      "error"
    );

    throw new Error(
      generateData?.msg ??
        generateData?.message ??
        "Unable to create NanoBanana generation task."
    );
  }

  return waitForTaskCompletion({
    apiKey,
    taskId: generateData.data.taskId,
    format,
    prompt
  });
}

async function waitForTaskCompletion({
  apiKey,
  taskId,
  format,
  prompt
}: {
  apiKey: string;
  taskId: string;
  format: ImageFormat;
  prompt: string;
}) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < MAX_WAIT_MS) {
    const response = await fetch(`${getRecordInfoUrl()}?taskId=${encodeURIComponent(taskId)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`
      },
      cache: "no-store"
    });

    const data = (await response.json().catch(() => null)) as TaskDetailsResponse | null;

    if (!response.ok || data?.code !== 200 || !data.data) {
      console.error("NanoBanana task details failed", {
        taskId,
        status: response.status,
        data
      });

      throw new Error(data?.msg ?? data?.message ?? "Unable to query NanoBanana task status.");
    }

    switch (data.data.successFlag) {
      case 0:
        await delay(POLL_INTERVAL_MS);
        break;
      case 1: {
        const url = data.data.response?.resultImageUrl;

        if (!url) {
          throw new Error("Task completed but result image URL is missing.");
        }

        return {
          taskId,
          url,
          format
        };
      }
      case 2:
      case 3:
        const providerErrorLog = {
          taskId,
          prompt,
          errorCode: data.data.errorCode,
          errorMessage: data.data.errorMessage
        };

        console.error("[NANO_BANANA_GENERATE_PROVIDER_ERROR]", providerErrorLog);
        await writeAppLog("nano-banana", {
          event: "provider_error",
          ...providerErrorLog
        }, "error");
        throw new Error(data.data.errorMessage || "NanoBanana generation failed.");
      default:
        await delay(POLL_INTERVAL_MS);
        break;
    }
  }

  throw new Error("NanoBanana generation timed out after 5 minutes.");
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getBaseUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function getCallbackUrl() {
  return process.env.NANO_BANANA_CALLBACK_URL?.trim() || `${getBaseUrl()}/api/v1/generate/callback`;
}

function getGenerateUrl() {
  return process.env.NANO_BANANA_API_URL?.trim() || "https://api.nanobananaapi.ai/api/v1/nanobanana/generate";
}

function getRecordInfoUrl() {
  return process.env.NANO_BANANA_RECORD_INFO_URL?.trim() || "https://api.nanobananaapi.ai/api/v1/nanobanana/record-info";
}
