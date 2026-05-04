import { Prisma } from "@prisma/client";
import { assertContentEnabled } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import {
  contentPayloadSchema,
  contentQuerySchema,
  kolImageGenerationSchema,
  kolPayloadSchema,
  kolQuerySchema,
  reviewPayloadSchema
} from "@/lib/validations";
import { buildKolImagePrompt } from "@/utils/promptBuilder";

function deriveKolFields(data: ReturnType<typeof kolPayloadSchema.parse>) {
  return {
    name: data.profile.persona.name.vi,
    description: `${data.profile.archetype.role}. ${data.profile.branding.slogan.vi}`,
    targetAudience: `${data.profile.audience.target_age} | ${data.profile.audience.interests.join(", ")}`,
    toneOfVoice: data.profile.personality.tone.vi,
    personalityTraits: data.profile.personality.traits,
    allowedTopics: data.profile.archetype.topics,
    restrictedTopics: data.profile.ai_behavior.do_not,
    contentStyleGuide: data.profile.ai_behavior.response_style,
    postingFrequency: data.profile.content_strategy.posting_frequency
  };
}

export async function listKols(searchParams: Record<string, string | string[] | undefined>) {
  const query = kolQuerySchema.parse(searchParams);
  const where: Prisma.KOLWhereInput = {
    isArchived: false,
    ...(query.category ? { category: query.category as never } : {}),
    ...(query.status ? { status: query.status as never } : {}),
    ...(query.language ? { languageProfiles: { some: { language: query.language as never } } } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { description: { contains: query.search, mode: "insensitive" } },
            { slug: { contains: query.search, mode: "insensitive" } }
          ]
        }
      : {})
  };

  const [items, total] = await prisma.$transaction([
    prisma.kOL.findMany({
      where,
      include: {
        languageProfiles: true,
        _count: { select: { generatedContents: true, imageAssets: true } }
      },
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize
    }),
    prisma.kOL.count({ where })
  ]);

  return {
    items,
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.ceil(total / query.pageSize)
  };
}

export async function getKolById(id: string) {
  return prisma.kOL.findUnique({
    where: { id },
    include: {
      languageProfiles: true,
      knowledgeSources: { orderBy: { updatedAt: "desc" } },
      socialAccounts: { orderBy: [{ platform: "asc" }, { createdAt: "asc" }] },
      imageAssets: { orderBy: { createdAt: "desc" } },
      videoAssets: { orderBy: { createdAt: "desc" } },
      generatedContents: {
        take: 5,
        orderBy: { updatedAt: "desc" },
        include: { reviews: { take: 1, orderBy: { reviewedAt: "desc" } } }
      },
      statusLogs: { orderBy: { createdAt: "desc" } }
    }
  });
}

export async function createKol(payload: unknown) {
  const data = kolPayloadSchema.parse(payload);
  const derived = deriveKolFields(data);

  return prisma.$transaction(async (tx) => {
    const kol = await tx.kOL.create({
      data: {
        slug: data.slug,
        avatarUrl: data.avatarUrl,
        baseImageUrl: data.baseImageUrl,
        videoBasePrompt: data.videoBasePrompt || null,
        videoBaseNegativePrompt: data.videoBaseNegativePrompt || null,
        category: data.category,
        notes: data.notes,
        profile: data.profile,
        status: data.status,
        ...derived,
        languageProfiles: { create: data.languageProfiles },
        knowledgeSources: {
          create: data.knowledgeSources.map((source) => ({
            ...source,
            lastSyncedAt: source.lastSyncedAt ? new Date(source.lastSyncedAt) : null
          }))
        },
        socialAccounts: {
          create: data.socialAccounts.map((account) => ({
            platform: account.platform,
            handle: account.handle || null,
            username: account.username || null,
            password: account.password || null,
            profileUrl: account.profileUrl || null,
            notes: account.notes || null,
            isActive: account.isActive
          }))
        }
      },
      include: {
        languageProfiles: true,
        knowledgeSources: true,
        socialAccounts: true
      }
    });

    await tx.statusLog.create({
      data: {
        entityType: "kol",
        entityId: kol.id,
        kolId: kol.id,
        nextStatus: data.status,
        note: "KOL created"
      }
    });

    return kol;
  });
}

export async function updateKol(id: string, payload: unknown) {
  const data = kolPayloadSchema.parse(payload);
  const previous = await prisma.kOL.findUnique({ where: { id } });
  if (!previous) return null;
  const derived = deriveKolFields(data);

  return prisma.$transaction(async (tx) => {
    const kol = await tx.kOL.update({
      where: { id },
      data: {
        slug: data.slug,
        avatarUrl: data.avatarUrl,
        baseImageUrl: data.baseImageUrl,
        videoBasePrompt: data.videoBasePrompt || null,
        videoBaseNegativePrompt: data.videoBaseNegativePrompt || null,
        category: data.category,
        notes: data.notes,
        profile: data.profile,
        status: data.status,
        ...derived,
        languageProfiles: { deleteMany: {}, create: data.languageProfiles },
        knowledgeSources: {
          deleteMany: {},
          create: data.knowledgeSources.map((source) => ({
            ...source,
            lastSyncedAt: source.lastSyncedAt ? new Date(source.lastSyncedAt) : null
          }))
        },
        socialAccounts: {
          deleteMany: {},
          create: data.socialAccounts.map((account) => ({
            platform: account.platform,
            handle: account.handle || null,
            username: account.username || null,
            password: account.password || null,
            profileUrl: account.profileUrl || null,
            notes: account.notes || null,
            isActive: account.isActive
          }))
        }
      },
      include: {
        languageProfiles: true,
        knowledgeSources: true,
        socialAccounts: true
      }
    });

    if (previous.status !== data.status) {
      await tx.statusLog.create({
        data: {
          entityType: "kol",
          entityId: kol.id,
          kolId: kol.id,
          previousStatus: previous.status,
          nextStatus: data.status,
          note: "KOL updated"
        }
      });
    }

    return kol;
  });
}

export async function archiveKol(id: string) {
  const existing = await prisma.kOL.findUnique({ where: { id } });
  if (!existing) return null;

  return prisma.$transaction(async (tx) => {
    const kol = await tx.kOL.update({
      where: { id },
      data: {
        status: "archived",
        isArchived: true,
        archivedAt: new Date()
      }
    });

    await tx.statusLog.create({
      data: {
        entityType: "kol",
        entityId: kol.id,
        kolId: kol.id,
        previousStatus: existing.status,
        nextStatus: "archived",
        note: "Soft archived from admin module"
      }
    });

    return kol;
  });
}

export async function createKolImageAsset(
  id: string,
  payload: unknown,
  generated: { url: string; format: string; taskId?: string },
  options?: { finalPrompt?: string }
) {
  const data = kolImageGenerationSchema.parse(payload);
  const kol = await prisma.kOL.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      profile: true
    }
  });

  if (!kol) {
    return null;
  }

  const profile = (kol.profile ?? {}) as Record<string, any>;
  const appearance = profile.appearance ?? {};
  const finalPrompt = options?.finalPrompt ?? buildKolImagePrompt({
    kolName: profile.persona?.name?.vi ?? kol.name,
    identityDescription: typeof appearance.description === "string" ? appearance.description : "",
    signatureTraits: Array.isArray(appearance.signature) ? appearance.signature : [],
    prompt: data.prompt,
    outfitPreset: data.outfitPreset,
    framing: data.framing,
    background: data.background,
    pose: data.pose,
    lighting: data.lighting,
    visualStyle: data.visualStyle
  });

  return prisma.kOLImageAsset.create({
    data: {
      kolId: kol.id,
      imageUrl: generated.url,
      prompt: data.prompt,
      finalPrompt,
      outfitPreset: data.outfitPreset,
      framing: data.framing,
      background: data.background || null,
      pose: data.pose || null,
      lighting: data.lighting || null,
      visualStyle: data.visualStyle || null,
      quality: data.quality,
      format: generated.format,
      providerTaskId: generated.taskId
    }
  });
}

export async function listContents(searchParams: Record<string, string | string[] | undefined>) {
  assertContentEnabled();
  const query = contentQuerySchema.parse(searchParams);
  const where: Prisma.GeneratedContentWhereInput = {
    ...(query.status ? { status: query.status as never } : {}),
    ...(query.language ? { language: query.language as never } : {}),
    ...(query.kolId ? { kolId: query.kolId } : {})
  };

  const [items, total] = await prisma.$transaction([
    prisma.generatedContent.findMany({
      where,
      include: {
        kol: { select: { id: true, name: true, slug: true } },
        reviews: { take: 1, orderBy: { reviewedAt: "desc" } }
      },
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize
    }),
    prisma.generatedContent.count({ where })
  ]);

  return {
    items,
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.ceil(total / query.pageSize)
  };
}

export async function createContent(payload: unknown) {
  assertContentEnabled();
  const data = contentPayloadSchema.parse(payload);

  return prisma.$transaction(async (tx) => {
    const content = await tx.generatedContent.create({ data });
    await tx.statusLog.create({
      data: {
        entityType: "content",
        entityId: content.id,
        contentId: content.id,
        nextStatus: data.status,
        note: "Content created"
      }
    });
    return content;
  });
}

export async function createReview(payload: unknown) {
  assertContentEnabled();
  const data = reviewPayloadSchema.parse(payload);

  return prisma.$transaction(async (tx) => {
    const currentContent = await tx.generatedContent.findUnique({ where: { id: data.generatedContentId } });
    if (!currentContent) throw new Error("Generated content not found");

    const review = await tx.contentReview.create({
      data: {
        generatedContentId: data.generatedContentId,
        reviewerName: data.reviewerName,
        reviewNote: data.reviewNote,
        status: data.status,
        reviewedAt: data.reviewedAt ? new Date(data.reviewedAt) : new Date()
      }
    });

    await tx.generatedContent.update({
      where: { id: data.generatedContentId },
      data: { status: data.status }
    });

    await tx.statusLog.create({
      data: {
        entityType: "content",
        entityId: currentContent.id,
        contentId: currentContent.id,
        previousStatus: currentContent.status,
        nextStatus: data.status,
        note: data.reviewNote
      }
    });

    return review;
  });
}
