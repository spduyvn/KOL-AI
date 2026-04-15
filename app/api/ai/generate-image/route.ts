import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { persistGeneratedImage } from "@/lib/generated-image-storage";
import { runNanoBananaGeneration } from "@/lib/nano-banana";
import { aiStudioImageGenerationSchema } from "@/lib/validations";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const kolId = searchParams.get("kolId")?.trim() || undefined;
    const take = Number(searchParams.get("take") ?? "60");

    const items = await prisma.aIStudioImage.findMany({
      where: kolId ? { kolId } : undefined,
      orderBy: { createdAt: "desc" },
      take: Number.isFinite(take) ? Math.min(Math.max(take, 1), 200) : 60
    });

    return NextResponse.json({
      items: items.map((item) => ({
        id: item.id,
        imageUrl: normalizeImageUrl(item.imageUrl),
        prompt: item.prompt,
        createdAt: item.createdAt.toISOString()
      }))
    });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Unable to load generated history." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = aiStudioImageGenerationSchema.parse(body);
    const folder = input.kolId ? `kols/${input.kolId}/ai-studio` : "ai-studio/general";

    const generated = await Promise.all(
      Array.from({ length: input.number_of_images }, async () => {
        const result = await runNanoBananaGeneration({
          prompt: input.prompt,
          quality: input.quality,
          format: "png"
        });

        const imageUrl = await persistGeneratedImage({
          sourceUrl: result.url,
          format: result.format,
          folder
        });

        return prisma.aIStudioImage.create({
          data: {
            kolId: input.kolId ?? null,
            prompt: input.prompt,
            imageUrl,
            provider: "nano-banana2",
            providerTaskId: result.taskId ?? null,
            numberOfImages: input.number_of_images,
            imageSize: input.image_size,
            quality: input.quality,
            format: result.format
          }
        });
      })
    );

    return NextResponse.json({
      prompt: input.prompt,
      images: generated.map((item) => ({
        id: item.id,
        imageUrl: normalizeImageUrl(item.imageUrl),
        prompt: item.prompt,
        createdAt: item.createdAt.toISOString()
      }))
    });
  } catch (error) {
    console.error("AI Studio generate image error:", error);

    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Unexpected AI Studio image generation error."
      },
      { status: 500 }
    );
  }
}

function normalizeImageUrl(url: string) {
  if (!url) {
    return "";
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return url.startsWith("/") ? url : `/${url}`;
}
