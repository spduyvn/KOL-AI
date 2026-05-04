import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { imageToVideoPayloadSchema } from "@/lib/validations";
import { createImageToVideoJob, preprocessIncomingImage } from "@/lib/image-to-video";
import { prisma } from "@/lib/prisma";

type ParsedRequestPayload = {
  image?: File;
  prompt: string;
  negative_prompt?: string;
  model_name: string;
  duration: number;
  mode: "standard" | "pro" | "fast";
  cfg_scale: number;
  aspect_ratio: "16:9" | "9:16" | "1:1";
  save_to_kol: boolean;
  kol_id?: string;
  source_image_id?: string;
};

export async function POST(request: Request) {
  try {
    const payload = await parsePayload(request);
    const input = imageToVideoPayloadSchema.parse(payload);

    if (input.save_to_kol && !input.kol_id) {
      return NextResponse.json({ message: "kol_id is required when save_to_kol is true." }, { status: 400 });
    }

    let sourceImageUrl = "";
    let sourceImageId: string | undefined = input.source_image_id;

    if (input.source_image_id) {
      const sourceAsset = await prisma.kOLImageAsset.findUnique({
        where: { id: input.source_image_id },
        select: {
          id: true,
          imageUrl: true,
          kolId: true
        }
      });

      if (!sourceAsset) {
        return NextResponse.json({ message: "Source image not found." }, { status: 404 });
      }

      sourceImageUrl = sourceAsset.imageUrl;
      sourceImageId = sourceAsset.id;

      if (input.kol_id && sourceAsset.kolId !== input.kol_id) {
        return NextResponse.json(
          { message: "source_image_id does not belong to the provided kol_id." },
          { status: 400 }
        );
      }
    } else if (payload.image) {
      const normalized = await preprocessIncomingImage(payload.image);
      sourceImageUrl = normalized.url;
    } else {
      return NextResponse.json(
        { message: "image is required when source_image_id is not provided." },
        { status: 400 }
      );
    }

    if (input.kol_id) {
      const kol = await prisma.kOL.findUnique({
        where: { id: input.kol_id },
        select: { id: true }
      });

      if (!kol) {
        return NextResponse.json({ message: "KOL not found." }, { status: 404 });
      }
    }

    const job = await createImageToVideoJob({
      sourceImageUrl,
      sourceImageId,
      prompt: input.prompt,
      negativePrompt: input.negative_prompt,
      modelName: input.model_name,
      duration: input.duration,
      mode: input.mode,
      cfgScale: input.cfg_scale,
      aspectRatio: input.aspect_ratio,
      saveToKol: input.save_to_kol,
      kolId: input.kol_id
    });

    return NextResponse.json(
      {
        job_id: job.id,
        status: "processing"
      },
      { status: 202 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

async function parsePayload(request: Request): Promise<ParsedRequestPayload> {
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const image = formData.get("image");

    return {
      image: image instanceof File && image.size > 0 ? image : undefined,
      prompt: String(formData.get("prompt") || ""),
      negative_prompt: String(formData.get("negative_prompt") || ""),
      model_name: String(formData.get("model_name") || "image2video"),
      duration: Number(formData.get("duration") || 0),
      mode: String(formData.get("mode") || "standard") as ParsedRequestPayload["mode"],
      cfg_scale: Number(formData.get("cfg_scale") || 0),
      aspect_ratio: String(formData.get("aspect_ratio") || "16:9") as ParsedRequestPayload["aspect_ratio"],
      save_to_kol: String(formData.get("save_to_kol") || "false") === "true",
      kol_id: asOptionalString(formData.get("kol_id")),
      source_image_id: asOptionalString(formData.get("source_image_id"))
    };
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  return {
    prompt: String(body.prompt || ""),
    negative_prompt: asOptionalString(body.negative_prompt),
    model_name: String(body.model_name || "image2video"),
    duration: Number(body.duration || 0),
    mode: String(body.mode || "standard") as ParsedRequestPayload["mode"],
    cfg_scale: Number(body.cfg_scale || 0),
    aspect_ratio: String(body.aspect_ratio || "16:9") as ParsedRequestPayload["aspect_ratio"],
    save_to_kol: asBoolean(body.save_to_kol),
    kol_id: asOptionalString(body.kol_id),
    source_image_id: asOptionalString(body.source_image_id)
  };
}

function asOptionalString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asBoolean(value: unknown) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    return value.toLowerCase() === "true";
  }

  return false;
}

function handleApiError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return NextResponse.json(
      { message: "Database request failed.", code: error.code },
      { status: 400 }
    );
  }

  if (error instanceof Error && error.name === "ZodError") {
    return NextResponse.json({ message: "Invalid payload.", error }, { status: 422 });
  }

  return NextResponse.json(
    { message: error instanceof Error ? error.message : "Unknown server error." },
    { status: 500 }
  );
}
