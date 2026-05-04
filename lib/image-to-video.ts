import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { extname, join } from "node:path";
import type { ImageToVideoMode, VideoGenerationStatus } from "@prisma/client";
import { writeAppLog } from "@/lib/file-logger";
import { prisma } from "@/lib/prisma";
import { getBaseUrl } from "@/lib/nano-banana";
import { getUploadsDir } from "@/lib/upload-storage";
import { VeoService, mapModeToVeoModel } from "@/lib/veo-service";
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const veoService = new VeoService();
const PROVIDER_POLL_INTERVAL_MS = 5_000;
const PROVIDER_POLL_MAX_ATTEMPTS = 180;
const MAX_JOB_ATTEMPTS = 500;

type CreateImageToVideoJobInput = {
  sourceImageUrl: string;
  sourceImageId?: string;
  prompt: string;
  negativePrompt?: string;
  modelName: string;
  duration: number;
  mode: ImageToVideoMode;
  cfgScale: number;
  aspectRatio: "16:9" | "9:16" | "1:1";
  saveToKol: boolean;
  kolId?: string;
};

type ProviderSubmitResult = {
  providerPayload: unknown;
  providerTaskId?: string;
  providerVideoUrl?: string;
};

const queue: string[] = [];
const queuedJobIds = new Set<string>();
let isQueueRunning = false;

export async function createImageToVideoJob(input: CreateImageToVideoJobInput) {
  const job = await prisma.videoGenerationJob.create({
    data: {
      kolId: input.kolId,
      sourceImageId: input.sourceImageId,
      sourceImageUrl: input.sourceImageUrl,
      prompt: input.prompt,
      negativePrompt: input.negativePrompt || null,
      modelName: input.modelName,
      duration: input.duration,
      mode: input.mode,
      cfgScale: input.cfgScale,
      providerPayload: {
        request: {
          aspect_ratio: input.aspectRatio
        }
      },
      saveToKol: input.saveToKol,
      status: "processing"
    }
  });

  await writeAppLog("image2video", {
    event: "job_created",
    jobId: job.id,
    kolId: job.kolId,
    sourceImageId: job.sourceImageId,
    sourceImageUrl: job.sourceImageUrl,
    prompt: job.prompt,
    negativePrompt: job.negativePrompt,
    modelName: job.modelName,
    duration: job.duration,
    mode: job.mode,
    cfgScale: job.cfgScale,
    aspectRatio: input.aspectRatio,
    saveToKol: job.saveToKol
  });

  enqueueImageToVideoJob(job.id);
  return job;
}

export function enqueueImageToVideoJob(jobId: string) {
  if (queuedJobIds.has(jobId)) {
    return;
  }

  queue.push(jobId);
  queuedJobIds.add(jobId);

  if (!isQueueRunning) {
    void runQueue();
  }
}

export async function tryRefreshVideoJob(jobId: string) {
  const job = await prisma.videoGenerationJob.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      status: true,
      updatedAt: true,
      attempts: true
    }
  });

  if (!job || job.status !== "processing") {
    return;
  }

  const idleMs = Date.now() - job.updatedAt.getTime();
  if (idleMs > 20_000 && job.attempts < MAX_JOB_ATTEMPTS) {
    enqueueImageToVideoJob(jobId);
  }
}

export async function preprocessIncomingImage(image: File) {
  if (!ALLOWED_IMAGE_TYPES.has(image.type)) {
    throw new Error("Image must be JPG, PNG, or WEBP.");
  }

  const uploadsDir = getUploadsDir();
  const extension = extname(image.name) || mimeToExtension(image.type);
  const fileName = `image2video-source-${Date.now()}-${randomUUID()}${extension}`;
  const filePath = join(uploadsDir, fileName);

  await mkdir(uploadsDir, { recursive: true });
  await writeFile(filePath, Buffer.from(await image.arrayBuffer()));

  return {
    localPath: filePath,
    url: `${getBaseUrl()}/uploads/${fileName}`
  };
}

export async function processImageToVideoJob(jobId: string) {
  const job = await prisma.videoGenerationJob.findUnique({ where: { id: jobId } });

  if (!job || job.status !== "processing") {
    return;
  }

  await prisma.videoGenerationJob.update({
    where: { id: job.id },
    data: {
      attempts: { increment: 1 }
    }
  });

  try {
    let providerTaskId = job.providerTaskId ?? undefined;
    let providerPayload: unknown = job.providerPayload ?? undefined;

    if (!providerTaskId) {
      const submitted = await submitProviderImageToVideo(job);

      if (submitted.providerVideoUrl) {
        const persisted = await persistRemoteVideo(submitted.providerVideoUrl);
        await completeJob(job.id, {
          providerTaskId: submitted.providerTaskId,
          providerPayload: submitted.providerPayload,
          videoUrl: persisted,
          thumbnailUrl: job.sourceImageUrl
        });
        return;
      }

      if (!submitted.providerTaskId) {
        throw new Error("Provider did not return task id or video url.");
      }

      providerTaskId = submitted.providerTaskId;
      providerPayload = submitted.providerPayload;

      await prisma.videoGenerationJob.update({
        where: { id: job.id },
        data: {
          providerTaskId,
          providerPayload: toJsonValue(providerPayload)
        }
      });
    }

    const final = await pollProviderVideoResult(providerTaskId);

    if (final.status === "failed") {
      throw new Error(final.errorMessage || "Provider task failed.");
    }

    if (!final.videoUrl) {
      await prisma.videoGenerationJob.update({
        where: { id: job.id },
        data: {
          providerTaskId,
          providerPayload: toJsonValue(final.raw ?? providerPayload)
        }
      });
      return;
    }

    const persistedVideoUrl = await persistRemoteVideo(final.videoUrl);

    await completeJob(job.id, {
      providerTaskId,
      providerPayload: final.raw ?? providerPayload,
      videoUrl: persistedVideoUrl,
      thumbnailUrl: job.sourceImageUrl
    });
  } catch (error) {
    await writeAppLog("image2video", {
      event: "job_failed",
      jobId: job.id,
      prompt: job.prompt,
      response: {
        error: error instanceof Error ? error.message : "Unknown video generation error."
      }
    }, "error");
    await markJobFailed(job.id, error instanceof Error ? error.message : "Unknown video generation error.");
  }
}

async function runQueue() {
  isQueueRunning = true;

  while (queue.length) {
    const nextJobId = queue.shift();
    if (!nextJobId) {
      continue;
    }
    queuedJobIds.delete(nextJobId);

    await processImageToVideoJob(nextJobId);
  }

  isQueueRunning = false;
}

async function submitProviderImageToVideo(job: {
  sourceImageUrl: string;
  prompt: string;
  negativePrompt: string | null;
  modelName: string;
  duration: number;
  mode: ImageToVideoMode;
  cfgScale: number;
  providerPayload: unknown;
}): Promise<ProviderSubmitResult> {
  const absoluteImageUrl = toAbsoluteUrl(job.sourceImageUrl);
  const model = mapModeToVeoModel(job.mode);
  const aspectRatio = getAspectRatioFromPayload(job.providerPayload);
  const requestPayload = {
    model,
    prompt: job.prompt,
    negativePrompt: job.negativePrompt || "",
    aspectRatio,
    resolution: "720p"
  };

  await writeAppLog("image2video", {
    event: "provider_request",
    prompt: job.prompt,
    endpoint: "shopaikey-veo:create",
    request: {
      ...requestPayload,
      sourceImageUrl: absoluteImageUrl
    }
  });

  let submitResult;

  try {
    submitResult = await veoService.generateVideo({
      prompt: job.prompt,
      model,
      negativePrompt: job.negativePrompt || "",
      images: [absoluteImageUrl],
      aspectRatio,
      resolution: "720p"
    });
  } catch (error) {
    await writeAppLog("image2video", {
      event: "provider_response",
      prompt: job.prompt,
      endpoint: "shopaikey-veo:create",
      response: {
        status: "error",
        error: error instanceof Error ? error.message : "Unknown provider error"
      }
    }, "error");
    throw error;
  }

  await writeAppLog("image2video", {
    event: "provider_response",
    prompt: job.prompt,
    endpoint: submitResult.endpoint,
    response: {
      status: 200,
      body: submitResult.raw
    }
  });

  return {
    providerPayload: submitResult.raw,
    providerTaskId: submitResult.videoId
  };
}

async function pollProviderVideoResult(taskId: string) {
  for (let attempt = 0; attempt < PROVIDER_POLL_MAX_ATTEMPTS; attempt += 1) {
    const statusResult = await fetchProviderTaskStatus(taskId);

    if (statusResult.videoUrl) {
      return statusResult;
    }

    if (statusResult.status === "failed") {
      return {
        ...statusResult,
        errorMessage: statusResult.errorMessage || "Provider marked job as failed."
      };
    }

    await sleep(PROVIDER_POLL_INTERVAL_MS);
  }

  return {
    status: "processing"
  };
}

async function fetchProviderTaskStatus(taskId: string): Promise<{
  status?: string;
  videoUrl?: string;
  errorMessage?: string;
  raw?: unknown;
}> {
  const response = await veoService.getVideoStatus(taskId);

  if (response.status === "completed" && response.videoUrl) {
    await writeAppLog("image2video", {
      event: "provider_status",
      taskId,
      response: {
        status: response.status,
        videoUrl: response.videoUrl,
        body: response.raw,
        endpoint: response.endpoint
      }
    });
    return {
      status: "done",
      videoUrl: response.videoUrl,
      raw: response.raw
    };
  }

  if (response.status === "failed") {
    await writeAppLog("image2video", {
      event: "provider_status",
      taskId,
      response: {
        status: response.status,
        errorMessage: response.errorMessage,
        body: response.raw,
        endpoint: response.endpoint
      }
    }, "error");
    return {
      status: "failed",
      errorMessage: response.errorMessage || "Provider task failed.",
      raw: response.raw
    };
  }

  return {
    status: "processing",
    raw: response.raw
  };
}

async function completeJob(
  jobId: string,
  data: {
    providerTaskId?: string;
    providerPayload?: unknown;
    videoUrl: string;
    thumbnailUrl?: string;
  }
) {
  const job = await prisma.videoGenerationJob.update({
    where: { id: jobId },
    data: {
      status: "done",
      generatedVideo: data.videoUrl,
      thumbnailUrl: data.thumbnailUrl || null,
      providerTaskId: data.providerTaskId || null,
      providerPayload: toJsonValue(data.providerPayload)
    }
  });

  if (job.saveToKol && job.kolId) {
    await prisma.kOLVideoAsset.create({
      data: {
        kolId: job.kolId,
        sourceImageId: job.sourceImageId,
        videoUrl: data.videoUrl,
        thumbnailUrl: data.thumbnailUrl || null,
        prompt: job.prompt,
        negativePrompt: job.negativePrompt,
        modelName: job.modelName,
        duration: job.duration,
        mode: job.mode,
        cfgScale: job.cfgScale,
        providerTaskId: data.providerTaskId || null,
        metadata: {
          job_id: job.id,
          source_image_id: job.sourceImageId,
          source_image_url: job.sourceImageUrl,
          mode: job.mode,
          cfg_scale: job.cfgScale,
          aspect_ratio: getAspectRatioFromPayload(job.providerPayload)
        }
      }
    });
  }

  await writeAppLog("image2video", {
    event: "job_done",
    jobId: job.id,
    prompt: job.prompt,
    response: {
      status: "done",
      generatedVideo: data.videoUrl,
      providerTaskId: data.providerTaskId,
      providerPayload: data.providerPayload
    }
  });
}

async function markJobFailed(jobId: string, message: string) {
  await prisma.videoGenerationJob.update({
    where: { id: jobId },
    data: {
      status: "failed",
      errorMessage: message
    }
  });
}

export async function persistRemoteVideo(videoUrl: string) {
  const response = await fetch(videoUrl);

  if (!response.ok) {
    throw new Error("Unable to download generated video from provider.");
  }

  const uploadsDir = getUploadsDir();
  const extension = extname(new URL(videoUrl).pathname) || ".mp4";
  const fileName = `image2video-${Date.now()}-${randomUUID()}${extension}`;
  const filePath = join(uploadsDir, fileName);

  await mkdir(uploadsDir, { recursive: true });
  await writeFile(filePath, Buffer.from(await response.arrayBuffer()));

  return `/uploads/${fileName}`;
}

export function normalizeVideoJobStatus(value: VideoGenerationStatus): VideoGenerationStatus {
  if (value === "done" || value === "failed") {
    return value;
  }

  return "processing";
}

function mimeToExtension(mimeType: string) {
  if (mimeType === "image/jpeg") {
    return ".jpg";
  }

  if (mimeType === "image/webp") {
    return ".webp";
  }

  return ".png";
}

function toAbsoluteUrl(url: string) {
  return url.startsWith("http") ? url : `${getBaseUrl()}${url}`;
}

function toJsonValue(value: unknown) {
  if (value === undefined) {
    return null;
  }

  return value as Record<string, unknown> | null;
}

function getAspectRatioFromPayload(value: unknown): "16:9" | "9:16" | "1:1" {
  if (!value || typeof value !== "object") {
    return "16:9";
  }

  const rawRatio = (((value as Record<string, unknown>).request as Record<string, unknown> | undefined)?.aspect_ratio);
  if (rawRatio === "16:9" || rawRatio === "9:16" || rawRatio === "1:1") {
    return rawRatio;
  }

  return "16:9";
}

function sleep(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
