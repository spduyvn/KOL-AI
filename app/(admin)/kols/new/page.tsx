import { KOLCategory, KOLStatus } from "@prisma/client";
import { KOLForm } from "@/components/kols/kol-form";
import { PageHeader } from "@/components/ui/page-header";

export default function NewKOLPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Tạo AI KOL"
        description="Thiết lập persona, hành vi ngôn ngữ, chiến lược nội dung, social account và quy tắc AI cho KOL mới."
      />
      <KOLForm
        mode="create"
        defaultValues={{
          slug: "",
          avatarUrl: "",
          baseImageUrl: "",
          videoBasePrompt: "",
          videoBaseNegativePrompt: "",
          status: KOLStatus.draft,
          category: KOLCategory.news,
          notes: "",
          personaNameVi: "",
          personaNameJa: "",
          personaAge: 20,
          personaGender: "female",
          personaNationality: "",
          personaLocation: "",
          personaLanguages: "vi, ja",
          archetypeRole: "",
          archetypeExpertiseLevel: "intermediate",
          archetypeTopics: "",
          personalityTraits: "",
          personalityToneVi: "",
          personalityToneJa: "",
          personalityStyle: "",
          personalityValues: "",
          appearanceDescription: "",
          appearanceStyleKeywords: "",
          appearanceSignature: "",
          contentStrategyPlatforms: "",
          contentStrategyFormats: "",
          contentStrategyPillars: "",
          contentStrategyPostingFrequency: "",
          languageBehaviorViStyle: "",
          languageBehaviorViPhrases: "",
          languageBehaviorJaStyle: "",
          languageBehaviorJaPhrases: "",
          audienceTargetAge: "",
          audienceInterests: "",
          audiencePainPoints: "",
          brandingSloganVi: "",
          brandingSloganJa: "",
          brandingHashtags: "",
          monetizationMethods: "",
          monetizationCategories: "",
          aiBehaviorContentRules: "",
          aiBehaviorDoNot: "",
          aiBehaviorResponseStyle: "",
          knowledgeSourcesInput: "Editorial Playbook|document|Shared drive reference|internal,persona|high|true",
          socialAccountsInput: "tiktok|@tenkenh|||https://tiktok.com/@tenkenh|Kenh chinh|true"
        }}
      />
    </div>
  );
}
