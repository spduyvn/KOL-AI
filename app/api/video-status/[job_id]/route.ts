import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { normalizeVideoJobStatus, tryRefreshVideoJob } from "@/lib/image-to-video";
import { prisma } from "@/lib/prisma";

export async function GET(_: Request, { params }: { params: Promise<{ job_id: string }> }) {
  try {
    const { job_id } = await params;
    await tryRefreshVideoJob(job_id);

    const job = await prisma.videoGenerationJob.findUnique({
      where: { id: job_id },
      include: {
        kol: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    if (!job) {
      return NextResponse.json({ message: "Job not found." }, { status: 404 });
    }

    return NextResponse.json({
      job_id: job.id,
      status: normalizeVideoJobStatus(job.status),
      generated_video: job.generatedVideo,
      thumbnail_url: job.thumbnailUrl,
      error_message: job.errorMessage,
      kol_id: job.kolId,
      prompt: job.prompt,
      negative_prompt: job.negativePrompt,
      model_name: job.modelName,
      duration: job.duration,
      mode: job.mode,
      cfg_scale: job.cfgScale,
      provider_task_id: job.providerTaskId,
      updated_at: job.updatedAt.toISOString()
    });
  } catch (error) {
    return handleApiError(error);
  }
}

function handleApiError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return NextResponse.json(
      { message: "Database request failed.", code: error.code },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { message: error instanceof Error ? error.message : "Unknown server error." },
    { status: 500 }
  );
}
