import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { KolImageStudio } from "@/components/kols/kol-image-studio";
import { KolImageToVideo } from "@/components/kols/kol-image-to-video";
import { KolJsonCopyButton } from "@/components/kols/kol-json-copy-button";
import { PageHeader } from "@/components/ui/page-header";
import { ReviewForm } from "@/components/contents/review-form";
import { CONTENT_DISABLED } from "@/lib/features";
import { formatDate } from "@/lib/utils";
import { getKolById } from "@/services/kols";

type KolProfile = {
  id?: string;
  persona?: {
    name?: { vi?: string; ja?: string };
    age?: number;
    gender?: string;
    nationality?: string;
    location?: string;
    languages?: string[];
  };
  archetype?: {
    category?: string;
    role?: string;
    expertise_level?: string;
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
  default_prompt?: string;
  default_negative_prompt?: string;
  default_aspect_ratio?: "16:9" | "9:16" | "1:1";
};

type KolBasePromptPreset = {
  basePrompt: string;
  sceneTemplate: string;
  voiceAndScript: string;
  negativePrompt: string;
};

const KOL_BASE_PROMPT_PRESETS: Record<string, KolBasePromptPreset> = {
  "yuna-creator-marketing": {
    basePrompt: `Yuna, 23-year-old Japanese-Vietnamese female creator coach. Modern streetwear outfit - bright pastel tones, clean cut. Slim fit, confident posture. Long black hair, natural makeup, expressive eyes. Always on-camera energy: quick gestures, forward-leaning stance.

Filming style: vertical 9:16 short-form video, social-first aesthetic. Bright studio or minimal urban background. Ring light or soft window light. Clean, uncluttered background. Color palette: white, soft pink, lime accents.

MAINTAIN CONSISTENT: same face, same hair, same outfit color palette across all scenes.`,
    sceneTemplate: `Yuna stands facing camera, slightly left-of-center frame. White or soft-lit minimal background. She speaks directly to camera with high energy - slight forward lean, hand gestures to emphasize points. Quick cuts every 2-3 seconds. Bright studio lighting. Caption overlay space at bottom 20% of frame.

Style: TikTok creator POV, not corporate. Casual but sharp.`,
    voiceAndScript: `Voice style: young female, energetic, fast-paced with clear diction. Bilingual Vietnamese-Japanese natural accent. Warm but direct - no filler pauses. Emphasizes numbers and action words. Ends sentences with upward inflection on calls-to-action.

Speed: 1.1-1.2x normal. Tone: coaching, encouraging, slightly playful.

HOOK (0-3s): [Cau hoi gay to mo hoac con so bat ngo]
Vi du: "90% creator bo cuoc o tuan thu 3 - day la ly do:"

BODY (3-40s): Checklist nhanh ne:
-> Buoc 1: [Hanh dong cu the]
-> Buoc 2: [Hanh dong cu the]
-> Buoc 3: [Hanh dong cu the]

CTA (40-60s): "Luu video nay lai. Lam truoc 3 buoc nay hom nay."
#creatorgrowth #contentsystem #socialmedia`,
    negativePrompt:
      "ugly, deformed, blurry face, inconsistent face, different person, age change, wrinkles, old appearance, dark clothing, heavy makeup, gothic style, low energy, slow movement, corporate suit, formal wear, boring background, cluttered room, low light, grainy, watermark, text artifacts, male presenter, different hair color, different hair length"
  }
};

function getKolBasePromptPreset(kol: { id: string; slug: string; name: string }) {
  const normalizedKeys = [kol.slug, kol.id, kol.name]
    .filter(Boolean)
    .map((value) => value.trim().toLowerCase());

  for (const key of normalizedKeys) {
    const preset = KOL_BASE_PROMPT_PRESETS[key];
    if (preset) {
      return preset;
    }
  }

  return null;
}

function buildVideoPromptFromSections(sections: Omit<KolBasePromptPreset, "negativePrompt">) {
  return [
    "Base Prompt:",
    sections.basePrompt,
    "",
    "Scene Templates:",
    sections.sceneTemplate,
    "",
    "Voice & Script:",
    sections.voiceAndScript
  ].join("\n");
}

export default async function KOLDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kol = await getKolById(id);

  if (!kol) {
    notFound();
  }

  const profile = (kol.profile ?? {}) as KolProfile;
  const latestPendingReview = CONTENT_DISABLED
    ? null
    : kol.generatedContents.find((content) => content.status === "pending_review");
  const viName = profile.persona?.name?.vi ?? kol.name;
  const jaName = profile.persona?.name?.ja ?? kol.slug;

  const exportJson = {
    id: profile.id ?? kol.id,
    persona: profile.persona ?? {
      name: { vi: kol.name, ja: kol.slug },
      age: null,
      gender: null,
      nationality: null,
      location: null,
      languages: kol.languageProfiles.map((item) => item.language)
    },
    archetype: profile.archetype ?? {
      category: kol.category,
      role: null,
      expertise_level: null,
      topics: kol.allowedTopics
    },
    personality: profile.personality ?? {
      traits: kol.personalityTraits,
      tone: { vi: kol.toneOfVoice, ja: null },
      style: [],
      values: []
    },
    appearance: profile.appearance ?? {
      description: null,
      style_keywords: [],
      signature: []
    },
    content_strategy: profile.content_strategy ?? {
      platforms: [],
      formats: [],
      pillars: [],
      posting_frequency: kol.postingFrequency
    },
    language_behavior: profile.language_behavior ?? {
      vi: { style: kol.languageProfiles.find((item) => item.language === "vi")?.styleNotes ?? null, common_phrases: [] },
      ja: { style: kol.languageProfiles.find((item) => item.language === "ja")?.styleNotes ?? null, common_phrases: [] }
    },
    audience: profile.audience ?? {
      target_age: null,
      interests: [],
      pain_points: []
    },
    branding: profile.branding ?? {
      slogan: { vi: null, ja: null },
      hashtags: []
    },
    monetization: profile.monetization ?? {
      methods: [],
      categories: []
    },
    ai_behavior: profile.ai_behavior ?? {
      content_rules: kol.allowedTopics,
      do_not: kol.restrictedTopics,
      response_style: kol.contentStyleGuide
    },
    social_accounts: (kol.socialAccounts ?? []).map((account) => ({
      platform: account.platform,
      handle: account.handle,
      username: account.username,
      password: account.password,
      profileUrl: account.profileUrl,
      notes: account.notes,
      isActive: account.isActive
    }))
  };
  const exportJsonString = JSON.stringify(exportJson, null, 2);
  const kolBasePromptPreset = getKolBasePromptPreset({ id: kol.id, slug: kol.slug, name: kol.name });
  const defaultPrompt =
    kol.videoBasePrompt ??
    kol.defaultPrompt ??
    (kolBasePromptPreset ? buildVideoPromptFromSections(kolBasePromptPreset) : null) ??
    profile.default_prompt ??
    `Keep ${viName} identity consistent with the source image, preserve facial features, and generate stable motion.`;
  const defaultNegativePrompt =
    kol.videoBaseNegativePrompt ??
    kol.defaultNegativePrompt ??
    kolBasePromptPreset?.negativePrompt ??
    profile.default_negative_prompt ??
    "identity shift, flicker, deformed face, low quality, blurry details, unstable hands, inconsistent lighting";
  const defaultAspectRatio = isValidAspectRatio(profile.default_aspect_ratio) ? profile.default_aspect_ratio : "16:9";

  return (
    <div className="space-y-8">
      <PageHeader
        title={viName}
        description={kol.description}
        action={
          <Link href={`/kols/${kol.id}/edit`}>
            <Button>Sua ho so</Button>
          </Link>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardHeader className="gap-5 md:flex-row md:items-start md:justify-between">
            <div className="flex items-center gap-4">
              <img
                src={kol.avatarUrl}
                alt={viName}
                className="h-24 w-24 rounded-3xl border border-slate-100 bg-slate-50 object-cover"
              />
              <div>
                <CardTitle className="text-2xl">{viName}</CardTitle>
                <p className="mt-1 text-sm text-slate-500">{jaName}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge>{exportJson.archetype.category ?? kol.category}</Badge>
                  <Badge variant={kol.status}>{kol.status}</Badge>
                  {exportJson.archetype.role ? <Badge>{exportJson.archetype.role}</Badge> : null}
                </div>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:w-[20rem]">
              <Metric label="Tuoi" value={exportJson.persona.age ? String(exportJson.persona.age) : "N/A"} />
              <Metric label="Gioi tinh" value={exportJson.persona.gender ?? "N/A"} />
              <Metric label="Quoc tich" value={exportJson.persona.nationality ?? "N/A"} />
              <Metric label="Khu vuc" value={exportJson.persona.location ?? "N/A"} />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <GridSection
              title="Persona"
              items={[
                { label: "Ten tieng Viet", value: viName },
                { label: "Ten tieng Nhat", value: jaName },
                { label: "Ngon ngu ho tro", value: joinList(exportJson.persona.languages) },
                { label: "Doi tuong muc tieu", value: kol.targetAudience },
                { label: "Ghi chu", value: kol.notes ?? "Chua co ghi chu" }
              ]}
            />

            <GridSection
              title="Archetype"
              items={[
                { label: "Danh muc", value: exportJson.archetype.category ?? kol.category },
                { label: "Vai tro", value: exportJson.archetype.role ?? "N/A" },
                { label: "Muc chuyen mon", value: exportJson.archetype.expertise_level ?? "N/A" },
                { label: "Chu de", value: joinList(exportJson.archetype.topics) }
              ]}
            />

            <GridSection
              title="Personality"
              items={[
                { label: "Traits", value: joinList(exportJson.personality.traits) },
                { label: "Tone VI", value: exportJson.personality.tone?.vi ?? kol.toneOfVoice },
                { label: "Tone JA", value: exportJson.personality.tone?.ja ?? "N/A" },
                { label: "Style", value: joinList(exportJson.personality.style) },
                { label: "Values", value: joinList(exportJson.personality.values) }
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Brand snapshot</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <StackBlock label="Slogan VI" value={exportJson.branding.slogan?.vi ?? "N/A"} />
            <StackBlock label="Slogan JA" value={exportJson.branding.slogan?.ja ?? "N/A"} />
            <StackBlock label="Hashtags" value={joinList(exportJson.branding.hashtags)} />
            <StackBlock label="Response style" value={exportJson.ai_behavior.response_style ?? kol.contentStyleGuide} />
            <StackBlock label="Content rules" value={joinList(exportJson.ai_behavior.content_rules)} />
            <StackBlock label="Do not" value={joinList(exportJson.ai_behavior.do_not)} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <SectionCard title="Appearance">
          <StackBlock label="Mo ta" value={exportJson.appearance.description ?? "N/A"} />
          <StackBlock label="Style keywords" value={joinList(exportJson.appearance.style_keywords)} />
          <StackBlock label="Signature" value={joinList(exportJson.appearance.signature)} />
        </SectionCard>

        <SectionCard title="Content strategy">
          <StackBlock label="Platforms" value={joinList(exportJson.content_strategy.platforms)} />
          <StackBlock label="Formats" value={joinList(exportJson.content_strategy.formats)} />
          <StackBlock label="Content pillars" value={joinList(exportJson.content_strategy.pillars)} />
          <StackBlock label="Posting frequency" value={exportJson.content_strategy.posting_frequency ?? kol.postingFrequency} />
        </SectionCard>

        <SectionCard title="Audience">
          <StackBlock label="Target age" value={exportJson.audience.target_age ?? "N/A"} />
          <StackBlock label="Interests" value={joinList(exportJson.audience.interests)} />
          <StackBlock label="Pain points" value={joinList(exportJson.audience.pain_points)} />
        </SectionCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard title="Language behavior">
          <LanguageBehaviorCard
            language="VI"
            style={exportJson.language_behavior.vi?.style ?? undefined}
            phrases={exportJson.language_behavior.vi?.common_phrases ?? []}
          />
          <LanguageBehaviorCard
            language="JA"
            style={exportJson.language_behavior.ja?.style ?? undefined}
            phrases={exportJson.language_behavior.ja?.common_phrases ?? []}
          />
        </SectionCard>

        <SectionCard title="Monetization">
          <StackBlock label="Methods" value={joinList(exportJson.monetization.methods)} />
          <StackBlock label="Categories" value={joinList(exportJson.monetization.categories)} />
        </SectionCard>
      </div>

      <KolImageStudio
        kolId={kol.id}
        kolName={viName}
        baseImageUrl={kol.baseImageUrl}
        imageAssets={kol.imageAssets.filter((asset) => asset.type === "generated").map((asset) => ({
          id: asset.id,
          imageUrl: asset.imageUrl,
          prompt: asset.prompt ?? "",
          finalPrompt: asset.finalPrompt ?? "",
          outfitPreset: asset.outfitPreset ?? "custom",
          framing: asset.framing ?? "half_body",
          background: asset.background,
          pose: asset.pose,
          lighting: asset.lighting,
          visualStyle: asset.visualStyle,
          quality: asset.quality ?? "high",
          format: asset.format ?? "png",
          createdAt: asset.createdAt.toISOString()
        }))}
      />

      <KolImageToVideo
        kolId={kol.id}
        kolName={viName}
        defaultPrompt={defaultPrompt}
        defaultNegativePrompt={defaultNegativePrompt}
        defaultAspectRatio={defaultAspectRatio}
        imageAssets={kol.imageAssets.filter((asset) => asset.type === "generated").map((asset) => ({
          id: asset.id,
          imageUrl: asset.imageUrl,
          prompt: asset.prompt ?? ""
        }))}
        videoAssets={kol.videoAssets.map((asset) => ({
          id: asset.id,
          videoUrl: asset.videoUrl,
          thumbnailUrl: asset.thumbnailUrl,
          prompt: asset.prompt,
          duration: asset.duration,
          mode: asset.mode,
          aspectRatio: extractAspectRatio(asset.metadata),
          createdAt: asset.createdAt.toISOString()
        }))}
      />

      <Card>
        <CardHeader className="md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>JSON KOL</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Du lieu JSON theo dung format profile de lay va tai su dung.</p>
          </div>
          <KolJsonCopyButton value={exportJsonString} />
        </CardHeader>
        <CardContent>
          <pre className="max-h-72 overflow-auto rounded-2xl border border-slate-200 bg-slate-950 p-4 text-xs leading-5 text-slate-100">
            <code>{exportJsonString}</code>
          </pre>
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tai khoan mang xa hoi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {exportJson.social_accounts.length ? exportJson.social_accounts.map((account) => (
              <div key={`${account.platform}-${account.handle ?? account.username ?? "empty"}`} className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900">{account.platform}</p>
                  <Badge variant={account.isActive ? "active" : "archived"}>{account.isActive ? "active" : "inactive"}</Badge>
                </div>
                <p className="mt-2 text-sm text-slate-700">Handle: {account.handle ?? "N/A"}</p>
                <p className="mt-1 text-sm text-slate-700">Username: {account.username ?? "N/A"}</p>
                <p className="mt-1 text-sm text-slate-700">Password: {account.password ?? "N/A"}</p>
                <p className="mt-1 break-all text-sm text-slate-700">Profile URL: {account.profileUrl ?? "N/A"}</p>
                <p className="mt-1 text-sm text-slate-500">Ghi chu: {account.notes ?? "N/A"}</p>
              </div>
            )) : <p className="text-sm text-slate-500">Chua co tai khoan mang xa hoi.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nguon tri thuc</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {kol.knowledgeSources.map((source) => (
              <div key={source.id} className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900">{source.name}</p>
                  <Badge>{source.sourceType}</Badge>
                  <Badge>{source.trustLevel}</Badge>
                  <Badge variant={source.isActive ? "active" : "archived"}>{source.isActive ? "active" : "inactive"}</Badge>
                </div>
                <p className="mt-3 break-all text-sm text-slate-600">{source.reference}</p>
                <p className="mt-2 text-xs text-slate-400">Tags: {joinList(source.tags)}</p>
                <p className="mt-1 text-xs text-slate-400">Last synced: {source.lastSyncedAt ? formatDate(source.lastSyncedAt) : "Never"}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nhat ky trang thai</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {kol.statusLogs.map((log) => (
              <div key={log.id} className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-slate-900">{log.previousStatus ? `${log.previousStatus} -> ${log.nextStatus}` : log.nextStatus}</p>
                  <p className="text-xs text-slate-400">{formatDate(log.createdAt)}</p>
                </div>
                <p className="mt-2 text-sm text-slate-600">{log.note ?? "Khong co ghi chu"}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {!CONTENT_DISABLED ? <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Noi dung gan day</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {kol.generatedContents.map((content) => (
              <div key={content.id} className="rounded-2xl border border-slate-100 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900">{content.title}</p>
                  <Badge>{content.contentType}</Badge>
                  <Badge>{content.language}</Badge>
                  <Badge variant={content.status}>{content.status}</Badge>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{content.generatedText}</p>
                <p className="mt-3 text-xs text-slate-400">Platform: {content.platform} â€¢ Quality score: {content.qualityScore} â€¢ Updated {formatDate(content.updatedAt)}</p>
                {content.reviews[0] ? (
                  <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm text-slate-600">
                    Reviewer {content.reviews[0].reviewerName}: {content.reviews[0].reviewNote}
                  </div>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Lich su duyet</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {kol.generatedContents.flatMap((content) =>
                content.reviews.map((review) => (
                  <div key={review.id} className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-slate-900">{review.reviewerName}</p>
                      <Badge variant={review.status}>{review.status}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{review.reviewNote}</p>
                    <p className="mt-2 text-xs text-slate-400">{formatDate(review.reviewedAt)}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {latestPendingReview ? <ReviewForm defaultContentId={latestPendingReview.id} /> : null}
        </div>
      </div> : null}
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function GridSection({ title, items }: { title: string; items: Array<{ label: string; value: string }> }) {
  return (
    <section className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">{title}</p>
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => (
          <Metric key={`${title}-${item.label}`} label={item.label} value={item.value} />
        ))}
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className="mt-2 text-sm leading-6 text-slate-800">{value}</p>
    </div>
  );
}

function StackBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className="mt-2 text-sm leading-6 text-slate-700">{value}</p>
    </div>
  );
}

function LanguageBehaviorCard({ language, style, phrases }: { language: string; style?: string; phrases?: string[] }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-900">{language}</p>
        <Badge>{language}</Badge>
      </div>
      <p className="mt-3 text-sm text-slate-700">{style ?? "N/A"}</p>
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Common phrases</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {(phrases?.length ? phrases : ["N/A"]).map((phrase) => (
          <span key={`${language}-${phrase}`} className="rounded-full bg-white px-3 py-1 text-xs text-slate-600 ring-1 ring-slate-200">
            {phrase}
          </span>
        ))}
      </div>
    </div>
  );
}

function joinList(value?: string[]) {
  return value && value.length ? value.join(", ") : "N/A";
}

function isValidAspectRatio(value: unknown): value is "16:9" | "9:16" | "1:1" {
  return value === "16:9" || value === "9:16" || value === "1:1";
}

function extractAspectRatio(metadata: unknown): "16:9" | "9:16" | "1:1" | undefined {
  if (!metadata || typeof metadata !== "object") {
    return undefined;
  }

  const value = (metadata as Record<string, unknown>).aspect_ratio;
  return isValidAspectRatio(value) ? value : undefined;
}
