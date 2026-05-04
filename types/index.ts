import type {
  ContentPlatform,
  ContentStatus,
  ContentType,
  KOLCategory,
  KOLStatus,
  LanguageCode,
  Prisma
} from "@prisma/client";

export type KOLListItem = Prisma.KOLGetPayload<{
  include: {
    languageProfiles: true;
    _count: { select: { generatedContents: true; imageAssets: true } };
  };
}>;

export type KOLDetail = Prisma.KOLGetPayload<{
  include: {
    languageProfiles: true;
    knowledgeSources: true;
    socialAccounts: true;
    imageAssets: { orderBy: { createdAt: "desc" } };
    videoAssets: { orderBy: { createdAt: "desc" } };
    generatedContents: {
      take: 5;
      orderBy: { updatedAt: "desc" };
      include: { reviews: { take: 1; orderBy: { reviewedAt: "desc" } } };
    };
    statusLogs: { orderBy: { createdAt: "desc" } };
  };
}>;

export type DashboardMetrics = {
  totalKOLs: number;
  activeKOLs: number;
  pendingReviewContents: number;
  publishedContents: number;
  flaggedContents: number;
  kolsByCategory: Array<{ category: KOLCategory; total: number }>;
  contentsByStatus: Array<{ status: ContentStatus; total: number }>;
  contentsByLanguage: Array<{ language: LanguageCode; total: number }>;
};

export type ContentListItem = Prisma.GeneratedContentGetPayload<{
  include: {
    kol: { select: { id: true; name: true; slug: true } };
    reviews: { take: 1; orderBy: { reviewedAt: "desc" } };
  };
}>;

export type KOLFormValues = {
  slug: string;
  avatarUrl: string;
  baseImageUrl: string;
  videoBasePrompt: string;
  videoBaseNegativePrompt: string;
  status: KOLStatus;
  category: KOLCategory;
  notes: string;
  personaNameVi: string;
  personaNameJa: string;
  personaAge: number;
  personaGender: "female" | "male" | "other";
  personaNationality: string;
  personaLocation: string;
  personaLanguages: string;
  archetypeRole: string;
  archetypeExpertiseLevel: "beginner" | "intermediate" | "expert";
  archetypeTopics: string;
  personalityTraits: string;
  personalityToneVi: string;
  personalityToneJa: string;
  personalityStyle: string;
  personalityValues: string;
  appearanceDescription: string;
  appearanceStyleKeywords: string;
  appearanceSignature: string;
  contentStrategyPlatforms: string;
  contentStrategyFormats: string;
  contentStrategyPillars: string;
  contentStrategyPostingFrequency: string;
  languageBehaviorViStyle: string;
  languageBehaviorViPhrases: string;
  languageBehaviorJaStyle: string;
  languageBehaviorJaPhrases: string;
  audienceTargetAge: string;
  audienceInterests: string;
  audiencePainPoints: string;
  brandingSloganVi: string;
  brandingSloganJa: string;
  brandingHashtags: string;
  monetizationMethods: string;
  monetizationCategories: string;
  aiBehaviorContentRules: string;
  aiBehaviorDoNot: string;
  aiBehaviorResponseStyle: string;
  knowledgeSourcesInput: string;
  socialAccountsInput: string;
};

export type ContentFormValues = {
  kolId: string;
  title: string;
  contentType: ContentType;
  language: LanguageCode;
  platform: ContentPlatform;
  generatedText: string;
  status: ContentStatus;
  qualityScore: number;
  riskFlag: boolean;
};
