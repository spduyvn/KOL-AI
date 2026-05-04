import { notFound } from "next/navigation";
import { KOLForm } from "@/components/kols/kol-form";
import { PageHeader } from "@/components/ui/page-header";
import { getKolById } from "@/services/kols";

type KolProfile = {
  persona?: {
    name?: { vi?: string; ja?: string };
    age?: number;
    gender?: "female" | "male" | "other";
    nationality?: string;
    location?: string;
    languages?: string[];
  };
  archetype?: {
    role?: string;
    expertise_level?: "beginner" | "intermediate" | "expert";
    topics?: string[];
  };
  personality?: {
    traits?: string[];
    tone?: { vi?: string; ja?: string };
    style?: string[];
    values?: string[];
  };
  appearance?: {
    description?: string;
    style_keywords?: string[];
    signature?: string[];
  };
  content_strategy?: {
    platforms?: string[];
    formats?: string[];
    pillars?: string[];
    posting_frequency?: string;
  };
  language_behavior?: {
    vi?: { style?: string; common_phrases?: string[] };
    ja?: { style?: string; common_phrases?: string[] };
  };
  audience?: {
    target_age?: string;
    interests?: string[];
    pain_points?: string[];
  };
  branding?: {
    slogan?: { vi?: string; ja?: string };
    hashtags?: string[];
  };
  monetization?: {
    methods?: string[];
    categories?: string[];
  };
  ai_behavior?: {
    content_rules?: string[];
    do_not?: string[];
    response_style?: string;
  };
};

function listToText(value?: string[]) {
  return value?.join(", ") ?? "";
}

export default async function EditKOLPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kol = await getKolById(id);
  if (!kol) notFound();

  const profile = (kol.profile ?? {}) as KolProfile;

  return (
    <div className="space-y-8">
      <PageHeader title={`Chỉnh sửa ${kol.name}`} description="Cập nhật toàn bộ profile, persona và hành vi AI của KOL." />
      <KOLForm
        mode="edit"
        kolId={kol.id}
        defaultValues={{
          slug: kol.slug,
          avatarUrl: kol.avatarUrl,
          baseImageUrl: kol.baseImageUrl ?? kol.avatarUrl,
          videoBasePrompt: kol.videoBasePrompt ?? kol.defaultPrompt ?? "",
          videoBaseNegativePrompt: kol.videoBaseNegativePrompt ?? kol.defaultNegativePrompt ?? "",
          status: kol.status,
          category: kol.category,
          notes: kol.notes ?? "",
          personaNameVi: profile.persona?.name?.vi ?? kol.name,
          personaNameJa: profile.persona?.name?.ja ?? "",
          personaAge: Number(profile.persona?.age ?? 20),
          personaGender: profile.persona?.gender ?? "female",
          personaNationality: profile.persona?.nationality ?? "",
          personaLocation: profile.persona?.location ?? "",
          personaLanguages: listToText(profile.persona?.languages),
          archetypeRole: profile.archetype?.role ?? "",
          archetypeExpertiseLevel: profile.archetype?.expertise_level ?? "intermediate",
          archetypeTopics: listToText(profile.archetype?.topics ?? kol.allowedTopics),
          personalityTraits: listToText(profile.personality?.traits ?? kol.personalityTraits),
          personalityToneVi: profile.personality?.tone?.vi ?? kol.toneOfVoice,
          personalityToneJa: profile.personality?.tone?.ja ?? "",
          personalityStyle: listToText(profile.personality?.style),
          personalityValues: listToText(profile.personality?.values),
          appearanceDescription: profile.appearance?.description ?? "",
          appearanceStyleKeywords: listToText(profile.appearance?.style_keywords),
          appearanceSignature: listToText(profile.appearance?.signature),
          contentStrategyPlatforms: listToText(profile.content_strategy?.platforms),
          contentStrategyFormats: listToText(profile.content_strategy?.formats),
          contentStrategyPillars: listToText(profile.content_strategy?.pillars),
          contentStrategyPostingFrequency: profile.content_strategy?.posting_frequency ?? kol.postingFrequency,
          languageBehaviorViStyle: profile.language_behavior?.vi?.style ?? "",
          languageBehaviorViPhrases: listToText(profile.language_behavior?.vi?.common_phrases),
          languageBehaviorJaStyle: profile.language_behavior?.ja?.style ?? "",
          languageBehaviorJaPhrases: listToText(profile.language_behavior?.ja?.common_phrases),
          audienceTargetAge: profile.audience?.target_age ?? "",
          audienceInterests: listToText(profile.audience?.interests),
          audiencePainPoints: listToText(profile.audience?.pain_points),
          brandingSloganVi: profile.branding?.slogan?.vi ?? "",
          brandingSloganJa: profile.branding?.slogan?.ja ?? "",
          brandingHashtags: listToText(profile.branding?.hashtags),
          monetizationMethods: listToText(profile.monetization?.methods),
          monetizationCategories: listToText(profile.monetization?.categories),
          aiBehaviorContentRules: listToText(profile.ai_behavior?.content_rules),
          aiBehaviorDoNot: listToText(profile.ai_behavior?.do_not ?? kol.restrictedTopics),
          aiBehaviorResponseStyle: profile.ai_behavior?.response_style ?? kol.contentStyleGuide,
          knowledgeSourcesInput: kol.knowledgeSources.map((source) => `${source.name}|${source.sourceType}|${source.reference}|${source.tags.join(",")}|${source.trustLevel}|${source.isActive}`).join("\n"),
          socialAccountsInput: (kol.socialAccounts ?? []).map((account) => `${account.platform}|${account.handle ?? ""}|${account.username ?? ""}|${account.password ?? ""}|${account.profileUrl ?? ""}|${account.notes ?? ""}|${account.isActive}`).join("\n")
        }}
      />
    </div>
  );
}
