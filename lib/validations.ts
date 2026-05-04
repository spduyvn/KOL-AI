import { z } from "zod";
import {
  CONTENT_PLATFORMS,
  CONTENT_STATUSES,
  CONTENT_TYPES,
  KNOWLEDGE_SOURCE_TYPES,
  KNOWLEDGE_TRUST_LEVELS,
  KOL_CATEGORIES,
  KOL_IMAGE_FRAMINGS,
  KOL_IMAGE_OUTFIT_PRESETS,
  KOL_STATUSES,
  IMAGE_TO_VIDEO_DURATIONS,
  IMAGE_TO_VIDEO_MODES,
  SUPPORTED_LANGUAGES
} from "@/lib/constants";

const enumFrom = <T extends readonly [string, ...string[]] | readonly string[]>(values: T) =>
  z.enum([...values] as [T[number], ...T[number][]]);

export const languageProfileSchema = z.object({
  language: enumFrom(SUPPORTED_LANGUAGES),
  styleNotes: z.string().trim().min(3, "Ghi chú phong cách là bắt buộc")
});

export const knowledgeSourceSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2),
  sourceType: enumFrom(KNOWLEDGE_SOURCE_TYPES),
  reference: z.string().trim().min(2),
  tags: z.array(z.string().trim().min(1)).default([]),
  trustLevel: enumFrom(KNOWLEDGE_TRUST_LEVELS),
  isActive: z.boolean().default(true),
  lastSyncedAt: z.string().datetime().nullable().optional()
});

export const socialAccountSchema = z.object({
  platform: z.enum(["facebook", "tiktok", "instagram", "x", "youtube", "zalo", "other"]),
  handle: z.string().trim().optional().nullable(),
  username: z.string().trim().optional().nullable(),
  password: z.string().trim().optional().nullable(),
  profileUrl: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
  isActive: z.boolean().default(true)
});

export const kolProfileSchema = z.object({
  id: z.string().trim().min(2),
  persona: z.object({
    name: z.object({ vi: z.string().trim().min(2), ja: z.string().trim().min(1) }),
    age: z.number().int().min(1).max(100),
    gender: z.enum(["female", "male", "other"]),
    nationality: z.string().trim().min(2),
    location: z.string().trim().min(2),
    languages: z.array(z.string().trim().min(1)).min(1)
  }),
  archetype: z.object({
    category: z.string().trim().min(2),
    role: z.string().trim().min(2),
    expertise_level: z.enum(["beginner", "intermediate", "expert"]),
    topics: z.array(z.string().trim().min(1)).min(1)
  }),
  personality: z.object({
    traits: z.array(z.string().trim().min(1)).min(1),
    tone: z.object({ vi: z.string().trim().min(2), ja: z.string().trim().min(1) }),
    style: z.array(z.string().trim().min(1)).min(1),
    values: z.array(z.string().trim().min(1)).min(1)
  }),
  appearance: z.object({
    description: z.string().trim().min(2),
    style_keywords: z.array(z.string().trim().min(1)).min(1),
    signature: z.array(z.string().trim().min(1)).min(1)
  }),
  content_strategy: z.object({
    platforms: z.array(z.string().trim().min(1)).min(1),
    formats: z.array(z.string().trim().min(1)).min(1),
    pillars: z.array(z.string().trim().min(1)).min(1),
    posting_frequency: z.string().trim().min(2)
  }),
  language_behavior: z.object({
    vi: z.object({ style: z.string().trim().min(2), common_phrases: z.array(z.string().trim().min(1)).min(1) }),
    ja: z.object({ style: z.string().trim().min(1), common_phrases: z.array(z.string().trim().min(1)).min(1) })
  }),
  audience: z.object({
    target_age: z.string().trim().min(2),
    interests: z.array(z.string().trim().min(1)).min(1),
    pain_points: z.array(z.string().trim().min(1)).min(1)
  }),
  branding: z.object({
    slogan: z.object({ vi: z.string().trim().min(2), ja: z.string().trim().min(1) }),
    hashtags: z.array(z.string().trim().min(1)).min(1)
  }),
  monetization: z.object({
    methods: z.array(z.string().trim().min(1)).min(1),
    categories: z.array(z.string().trim().min(1)).min(1)
  }),
  ai_behavior: z.object({
    content_rules: z.array(z.string().trim().min(1)).min(1),
    do_not: z.array(z.string().trim().min(1)).min(1),
    response_style: z.string().trim().min(2)
  })
});

export const kolPayloadSchema = z.object({
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/, "Slug phải viết thường và dùng dấu gạch nối"),
  avatarUrl: z.string().trim().min(1, "Ảnh đại diện là bắt buộc"),
  baseImageUrl: z.string().trim().min(1, "Base image là bắt buộc"),
  videoBasePrompt: z.string().trim().optional().default(""),
  videoBaseNegativePrompt: z.string().trim().optional().default(""),
  category: enumFrom(KOL_CATEGORIES),
  notes: z.string().trim().optional().default(""),
  status: enumFrom(KOL_STATUSES),
  profile: kolProfileSchema,
  languageProfiles: z.array(languageProfileSchema).min(1),
  knowledgeSources: z.array(knowledgeSourceSchema).default([]),
  socialAccounts: z.array(socialAccountSchema).default([])
});

export const kolImageGenerationSchema = z.object({
  prompt: z.string().trim().min(10),
  outfitPreset: enumFrom(KOL_IMAGE_OUTFIT_PRESETS).default("custom"),
  framing: enumFrom(KOL_IMAGE_FRAMINGS),
  background: z.string().trim().max(200).optional().default(""),
  pose: z.string().trim().max(200).optional().default(""),
  lighting: z.string().trim().max(200).optional().default(""),
  visualStyle: z.string().trim().max(200).optional().default(""),
  quality: z.enum(["low", "medium", "high"]).default("high"),
  format: z.enum(["jpg", "png"]).default("png")
});

export const kolQuerySchema = z.object({
  category: z.string().optional(),
  status: z.string().optional(),
  language: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(50).default(10)
});

export const contentPayloadSchema = z.object({
  kolId: z.string().min(1),
  title: z.string().trim().min(3),
  contentType: enumFrom(CONTENT_TYPES),
  language: enumFrom(SUPPORTED_LANGUAGES),
  platform: enumFrom(CONTENT_PLATFORMS),
  generatedText: z.string().trim().min(10),
  status: enumFrom(CONTENT_STATUSES).default("draft"),
  qualityScore: z.number().min(0).max(100),
  riskFlag: z.boolean().default(false)
});

export const contentQuerySchema = z.object({
  status: z.string().optional(),
  language: z.string().optional(),
  kolId: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(50).default(10)
});

export const reviewPayloadSchema = z.object({
  generatedContentId: z.string().min(1),
  reviewerName: z.string().trim().min(2),
  reviewNote: z.string().trim().min(3),
  status: enumFrom(CONTENT_STATUSES),
  reviewedAt: z.string().datetime().optional()
});

export const aiStudioImageGenerationSchema = z.object({
  prompt: z.string().trim().min(10),
  number_of_images: z.number().int().min(1).max(5),
  image_size: z.string().trim().min(3).optional().default("1024x1024"),
  quality: z.enum(["low", "medium", "high"]).default("high"),
  kolId: z.string().trim().min(1).optional()
});

export const imageToVideoPayloadSchema = z.object({
  prompt: z.string().trim().min(1),
  negative_prompt: z.string().trim().max(1000).optional().default(""),
  model_name: z.string().trim().min(1).default("image2video"),
  duration: z.coerce.number().int().refine((value) => IMAGE_TO_VIDEO_DURATIONS.includes(value as 3 | 5 | 10), {
    message: "Invalid duration"
  }),
  mode: enumFrom(IMAGE_TO_VIDEO_MODES).default("standard"),
  cfg_scale: z.coerce.number().min(1).max(20).default(7.5),
  aspect_ratio: z.enum(["16:9", "9:16", "1:1"]).default("16:9"),
  save_to_kol: z.coerce.boolean().default(false),
  kol_id: z.string().trim().optional(),
  source_image_id: z.string().trim().optional()
});
