import type { ImageQuality } from "@/utils/promptBuilder";

export const COUNTRY_OPTIONS = [
  { label: "Vietnam", value: "Vietnamese" },
  { label: "Japan", value: "Japanese" },
  { label: "Korea", value: "Korean" },
  { label: "Thailand", value: "Thai" },
  { label: "China", value: "Chinese" },
  { label: "United States", value: "American" }
] as const;

export const GENDER_OPTIONS = [
  { label: "Female", value: "female" },
  { label: "Male", value: "male" },
  { label: "Other", value: "other" }
] as const;

export const AGE_OPTIONS = [
  { label: "18", value: "18" },
  { label: "20", value: "20" },
  { label: "25", value: "25" },
  { label: "30", value: "30" },
  { label: "35", value: "35" },
  { label: "40", value: "40" }
] as const;

export const HAIR_COLOR_OPTIONS = [
  { label: "Black", value: "black hair" },
  { label: "Dark brown", value: "dark brown hair" },
  { label: "Brown", value: "brown hair" },
  { label: "Blonde", value: "blonde hair" },
  { label: "Silver", value: "silver hair" }
] as const;

export const SKIN_TONE_OPTIONS = [
  { label: "Fair", value: "fair skin" },
  { label: "Light", value: "light skin" },
  { label: "Medium", value: "medium skin" },
  { label: "Tan", value: "tan skin" },
  { label: "Deep", value: "deep skin" }
] as const;

export const IMAGE_COUNT_OPTIONS = [
  { label: "1 image", value: "1" },
  { label: "3 images", value: "3" },
  { label: "5 images", value: "5" }
] as const;

export const IMAGE_SIZE_OPTIONS = [
  { label: "1024x1024", value: "1024x1024" },
  { label: "1024x1536", value: "1024x1536" },
  { label: "1536x1024", value: "1536x1024" }
] as const;

export const QUALITY_OPTIONS = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" }
] as const;

export type StudioBuilderValues = {
  country: string;
  gender: string;
  age: string;
  height: string;
  weight: string;
  hairColor: string;
  skinColor: string;
  numberOfImages: string;
  imageSize: string;
  quality: ImageQuality;
};

export type ManualStudioPromptValues = {
  prompt: string;
  numberOfImages: string;
  imageSize: string;
  quality: ImageQuality;
};

export const DEFAULT_STUDIO_BUILDER_VALUES: StudioBuilderValues = {
  country: COUNTRY_OPTIONS[1].value,
  gender: GENDER_OPTIONS[0].value,
  age: AGE_OPTIONS[2].value,
  height: "165 cm",
  weight: "52 kg",
  hairColor: HAIR_COLOR_OPTIONS[0].value,
  skinColor: SKIN_TONE_OPTIONS[0].value,
  numberOfImages: IMAGE_COUNT_OPTIONS[0].value,
  imageSize: IMAGE_SIZE_OPTIONS[0].value,
  quality: "high"
};

export const DEFAULT_MANUAL_STUDIO_VALUES: ManualStudioPromptValues = {
  prompt: "",
  numberOfImages: IMAGE_COUNT_OPTIONS[0].value,
  imageSize: IMAGE_SIZE_OPTIONS[0].value,
  quality: "high"
};

export function buildStudioPrompt(values: StudioBuilderValues) {
  const basePrompt = [
    `a ${values.age}-year-old ${values.country} ${values.gender}`,
    buildBodyDescription(values.height, values.weight, values.skinColor, values.hairColor),
    "standing in a neutral pose",
    "facing camera",
    "arms relaxed",
    "straight posture",
    "full body shot",
    "centered subject",
    "wearing simple blue jeans and a plain white t-shirt",
    "simple outfit",
    "plain white background",
    "clean white studio background",
    "soft even lighting",
    "realistic photo"
  ]
    .filter(Boolean)
    .join(", ");

  return validateStudioBasePrompt(cleanPrompt(basePrompt));
}

function buildBodyDescription(height: string, weight: string, skinColor: string, hairColor: string) {
  return [height.trim(), weight.trim(), skinColor.trim(), hairColor.trim()]
    .filter(Boolean)
    .join(", ");
}

function cleanPrompt(prompt: string) {
  const blockedTokens = [
    "cinematic",
    "fantasy",
    "dramatic shadows",
    "street style",
    "luxury editorial",
    "playful mood",
    "fashion style"
  ];

  let normalized = prompt.toLowerCase();

  for (const token of blockedTokens) {
    normalized = normalized.replace(new RegExp(token, "gi"), "");
  }

  const segments = normalized
    .split(",")
    .map((segment) => segment.trim())
    .filter(Boolean);

  return Array.from(new Set(segments)).join(", ");
}

function validateStudioBasePrompt(prompt: string) {
  const requiredPhrases = [
    "full body shot",
    "plain white background",
    "simple outfit"
  ];

  const missingPhrases = requiredPhrases.filter((phrase) => !prompt.includes(phrase));
  const merged = [...prompt.split(",").map((item) => item.trim()).filter(Boolean), ...missingPhrases];

  return Array.from(new Set(merged)).join(", ");
}
