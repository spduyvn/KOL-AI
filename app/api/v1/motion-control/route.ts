import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getBaseUrl } from "@/lib/nano-banana";
import { getUploadsDir } from "@/lib/upload-storage";

const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024;
const ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/quicktime"]);
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const characterImage = formData.get("character_image");
    const motionVideo = formData.get("motion_video");
    const prompt = formData.get("prompt");
    const mode = formData.get("mode");
    const motionStrength = Number(formData.get("motion_strength") ?? 80);

    if (!(characterImage instanceof File) || characterImage.size === 0) {
      return NextResponse.json({ message: "Character image is required." }, { status: 400 });
    }

    if (!(motionVideo instanceof File) || motionVideo.size === 0) {
      return NextResponse.json({ message: "Motion video is required." }, { status: 400 });
    }

    if (!ALLOWED_IMAGE_TYPES.has(characterImage.type)) {
      return NextResponse.json({ message: "Character image must be JPG, PNG, or WEBP." }, { status: 400 });
    }

    if (!ALLOWED_VIDEO_TYPES.has(motionVideo.type)) {
      return NextResponse.json({ message: "Motion video must be MP4 or MOV." }, { status: 400 });
    }

    if (motionVideo.size > MAX_VIDEO_SIZE_BYTES) {
      return NextResponse.json({ message: "Motion video size must be <= 100MB." }, { status: 400 });
    }

    if (mode !== "image" && mode !== "video") {
      return NextResponse.json({ message: "Mode must be image or video." }, { status: 400 });
    }

    const providerApiKey = process.env.SHOPAIKEY_API_KEY || process.env.KLING_API_KEY;

    if (!providerApiKey) {
      return NextResponse.json(
        { message: "SHOPAIKEY_API_KEY (or KLING_API_KEY) is not configured." },
        { status: 500 }
      );
    }

    const baseApiUrl = (process.env.SHOPAIKEY_API_BASE_URL ?? "https://shopaikey.com").replace(/\/$/, "");
    const endpoint = `${baseApiUrl}/kling/v1/videos/motion-control`;
    const characterImageUrl = await persistIncomingFile(characterImage, "motion-character");
    const motionVideoUrl = await persistIncomingFile(motionVideo, "motion-reference");

    const providerPayload = new FormData();
    providerPayload.append("mode", mode);
    providerPayload.append("prompt", typeof prompt === "string" ? prompt : "");
    providerPayload.append("motion_strength", String(clampStrength(motionStrength)));

    providerPayload.append("character_image", characterImage);
    providerPayload.append("image", characterImage);
    providerPayload.append("reference_image", characterImage);
    providerPayload.append("character_image_url", characterImageUrl);
    providerPayload.append("image_url", characterImageUrl);

    providerPayload.append("motion_video", motionVideo);
    providerPayload.append("video", motionVideo);
    providerPayload.append("reference_video", motionVideo);
    providerPayload.append("motion_video_url", motionVideoUrl);
    providerPayload.append("video_url", motionVideoUrl);

    const providerResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${providerApiKey}`,
        "x-api-key": providerApiKey
      },
      body: providerPayload
    });

    const responseData = (await providerResponse.json().catch(() => null)) as
      | Record<string, unknown>
      | null;

    if (!providerResponse.ok) {
      return NextResponse.json(
        {
          message:
            readString(responseData?.message) ||
            readString(responseData?.msg) ||
            "Motion control request failed at provider.",
          providerResponse: responseData
        },
        { status: providerResponse.status }
      );
    }

    const providerVideoUrl = findFirstString(responseData, [
      "video_url",
      "videoUrl",
      "url",
      "data.video_url",
      "data.videoUrl",
      "data.url",
      "result.video_url",
      "result.videoUrl",
      "result.url"
    ]);
    const taskId = findFirstString(responseData, [
      "task_id",
      "taskId",
      "data.task_id",
      "data.taskId",
      "id",
      "data.id"
    ]);

    if (providerVideoUrl) {
      const storedVideoUrl = await persistRemoteVideo(providerVideoUrl);

      return NextResponse.json({
        status: "completed",
        videoUrl: storedVideoUrl,
        taskId,
        providerResponse: responseData
      });
    }

    return NextResponse.json({
      status: "submitted",
      taskId,
      message: "Provider accepted request but no video URL was returned yet.",
      providerResponse: responseData
    });
  } catch (error) {
    console.error("Motion control route error:", error);
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Unexpected motion control error." },
      { status: 500 }
    );
  }
}

async function persistIncomingFile(file: File, prefix: string) {
  const uploadsDir = getUploadsDir();
  const extension = extname(file.name) || fallbackExtensionByMime(file.type);
  const fileName = `${prefix}-${Date.now()}-${randomUUID()}${extension}`;
  const filePath = join(uploadsDir, fileName);

  await mkdir(uploadsDir, { recursive: true });
  await writeFile(filePath, Buffer.from(await file.arrayBuffer()));

  return `${getBaseUrl()}/uploads/${fileName}`;
}

async function persistRemoteVideo(videoUrl: string) {
  const response = await fetch(videoUrl);

  if (!response.ok) {
    throw new Error("Unable to download generated video from provider.");
  }

  const uploadsDir = getUploadsDir();
  const extension = extname(new URL(videoUrl).pathname) || ".mp4";
  const fileName = `motion-output-${Date.now()}-${randomUUID()}${extension}`;
  const filePath = join(uploadsDir, fileName);

  await mkdir(uploadsDir, { recursive: true });
  await writeFile(filePath, Buffer.from(await response.arrayBuffer()));

  return `/uploads/${fileName}`;
}

function readString(value: unknown) {
  return typeof value === "string" ? value : null;
}

function clampStrength(value: number) {
  if (!Number.isFinite(value)) {
    return 80;
  }

  return Math.min(100, Math.max(0, Math.round(value)));
}

function fallbackExtensionByMime(mimeType: string) {
  if (mimeType === "video/quicktime") {
    return ".mov";
  }

  if (mimeType === "video/mp4") {
    return ".mp4";
  }

  if (mimeType === "image/jpeg") {
    return ".jpg";
  }

  if (mimeType === "image/webp") {
    return ".webp";
  }

  return ".png";
}

function findFirstString(payload: Record<string, unknown> | null, paths: string[]) {
  if (!payload) {
    return undefined;
  }

  for (const path of paths) {
    const value = getPath(payload, path);
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }

  return undefined;
}

function getPath(payload: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((accumulator, key) => {
    if (typeof accumulator !== "object" || accumulator === null) {
      return undefined;
    }

    return (accumulator as Record<string, unknown>)[key];
  }, payload);
}
