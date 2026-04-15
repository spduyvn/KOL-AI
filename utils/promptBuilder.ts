export const QUALITY_OPTIONS = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" }
] as const;

export const FORMAT_OPTIONS = [
  { label: "JPG", value: "jpg" },
  { label: "PNG", value: "png" }
] as const;

export const NATIONALITY_OPTIONS = [
  { label: "Vietnamese", value: "Vietnamese" },
  { label: "Japanese", value: "Japanese" },
  { label: "Korean", value: "Korean" },
  { label: "Thai", value: "Thai" },
  { label: "Chinese", value: "Chinese" },
  { label: "American", value: "American" }
] as const;

export const FRAMING_OPTIONS = [
  { label: "Full body", value: "full_body" },
  { label: "From knees up", value: "knee_up" },
  { label: "From waist up", value: "waist_up" },
  { label: "From chest up", value: "chest_up" },
  { label: "Headshot", value: "headshot" },
  { label: "Extreme close-up", value: "close_up" }
] as const;

export const CAMERA_ANGLE_OPTIONS = [
  { label: "Front", value: "front" },
  { label: "Side", value: "side" },
  { label: "45 degree", value: "45_degree" },
  { label: "Low angle", value: "low_angle" },
  { label: "High angle", value: "high_angle" }
] as const;

export const MERGE_STYLE_OPTIONS = [
  { label: "Realistic", value: "realistic" },
  { label: "Studio", value: "studio" },
  { label: "Fashion", value: "fashion" },
  { label: "Cinematic", value: "cinematic" }
] as const;

export const PRODUCT_TYPE_OPTIONS = [
  { label: "Clothing", value: "clothing" },
  { label: "Bag", value: "bag" },
  { label: "Cosmetic", value: "cosmetic" },
  { label: "Small item", value: "small_item" }
] as const;

export const KOL_OUTFIT_PRESET_OPTIONS = [
  { label: "Casual", value: "casual" },
  { label: "Office", value: "office" },
  { label: "Gym", value: "gym" },
  { label: "Dress", value: "dress" },
  { label: "Seasonal fashion", value: "seasonal_fashion" },
  { label: "Custom", value: "custom" }
] as const;

export const KOL_FRAMING_OPTIONS = [
  { label: "Full body", value: "full_body" },
  { label: "Half body", value: "half_body" },
  { label: "Close-up portrait", value: "close_up_portrait" }
] as const;

export type ImageQuality = (typeof QUALITY_OPTIONS)[number]["value"];
export type ImageFormat = (typeof FORMAT_OPTIONS)[number]["value"];
export type CharacterFraming = (typeof FRAMING_OPTIONS)[number]["value"];
export type CameraAngle = (typeof CAMERA_ANGLE_OPTIONS)[number]["value"];
export type MergeStyle = (typeof MERGE_STYLE_OPTIONS)[number]["value"];
export type ProductType = (typeof PRODUCT_TYPE_OPTIONS)[number]["value"];
export type KOLOutfitPreset = (typeof KOL_OUTFIT_PRESET_OPTIONS)[number]["value"];
export type KOLFraming = (typeof KOL_FRAMING_OPTIONS)[number]["value"];

export type BuilderFormValues = {
  nationality: string;
  gender: "male" | "female";
  framing?: CharacterFraming;
  cameraAngle?: CameraAngle;
  hairStyle: string;
  hairColor: string;
  skinColor: string;
  eyeColor: string;
  eyeShape: string;
  noseType: string;
  mouthType: string;
  faceShape?: string;
  ageRange?: string;
  expression?: string;
  quality: ImageQuality;
  format: ImageFormat;
};

export type GeneratedImageResult = {
  url: string;
  format: string;
  taskId?: string;
};

type BuildKolImagePromptInput = {
  kolName: string;
  identityDescription?: string;
  signatureTraits?: string[];
  prompt: string;
  outfitPreset: KOLOutfitPreset;
  framing: KOLFraming;
  background?: string;
  pose?: string;
  lighting?: string;
  visualStyle?: string;
};

const VN_TO_EN_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bbg\b/gi, "background"],
  [/chuyển/gi, "change"],
  [/qua|sang/gi, "to"],
  [/bãi biển/gi, "beach"],
  [/biển/gi, "beach"],
  [/văn phòng/gi, "office"],
  [/phòng gym/gi, "gym"],
  [/công viên/gi, "park"],
  [/quán cà phê/gi, "cafe"],
  [/ngoài trời/gi, "outdoor"],
  [/trong nhà/gi, "indoor"],
  [/ánh sáng mềm/gi, "soft lighting"],
  [/ánh sáng tự nhiên/gi, "natural lighting"],
  [/chân dung cận mặt/gi, "close-up portrait"],
  [/bán thân/gi, "half body"],
  [/toàn thân/gi, "full body"],
  [/\s+/g, " "]
];

export const CHARACTER_BUILDER_DEFAULTS: BuilderFormValues = {
  nationality: NATIONALITY_OPTIONS[0].value,
  gender: "female",
  framing: "waist_up",
  cameraAngle: "front",
  hairStyle: "long",
  hairColor: "black",
  skinColor: "fair",
  eyeColor: "brown",
  eyeShape: "almond",
  noseType: "small",
  mouthType: "full",
  faceShape: "",
  ageRange: "",
  expression: "gentle smile",
  quality: "medium",
  format: "png"
};

const FRAMING_PROMPT_MAP: Record<CharacterFraming, string> = {
  full_body: "full body shot",
  knee_up: "shot from knees up",
  waist_up: "waist-up shot",
  chest_up: "chest-up portrait",
  headshot: "headshot portrait",
  close_up: "extreme close-up face"
};

const CAMERA_ANGLE_PROMPT_MAP: Record<CameraAngle, string> = {
  front: "front view",
  side: "side profile",
  "45_degree": "45-degree angle",
  low_angle: "low angle shot",
  high_angle: "high angle shot"
};

const KOL_FRAMING_PROMPT_MAP: Record<KOLFraming, string> = {
  full_body: "full body composition",
  half_body: "half body composition",
  close_up_portrait: "close-up portrait framing"
};

const KOL_OUTFIT_PROMPT_MAP: Record<KOLOutfitPreset, string> = {
  casual: "casual everyday outfit",
  office: "officewear look",
  gym: "gym and activewear outfit",
  dress: "elegant dress styling",
  seasonal_fashion: "seasonal fashion look",
  custom: "custom wardrobe styling"
};

export function buildPromptFromForm(data: BuilderFormValues) {
  const framingDescription = data.framing ? FRAMING_PROMPT_MAP[data.framing] : "waist-up shot";
  const cameraAngleDescription = data.cameraAngle
    ? CAMERA_ANGLE_PROMPT_MAP[data.cameraAngle]
    : null;

  return [
    `${articleFor(framingDescription)} ${framingDescription}`,
    cameraAngleDescription,
    `${data.nationality} ${data.gender}`,
    data.ageRange ? `in the ${data.ageRange} age range` : "",
    `with ${data.skinColor} skin`,
    data.faceShape ? `${data.faceShape} face shape` : "",
    `${data.hairStyle} ${data.hairColor} hair`,
    `${data.eyeColor} ${data.eyeShape} eyes`,
    `${data.noseType} nose`,
    `${data.mouthType} lips`,
    data.expression || "",
    "high detail",
    "realistic lighting"
  ]
    .filter(Boolean)
    .join(", ")
    .replace(/\s+,/g, ",")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildMergeCharacterOutfitPrompt(style?: MergeStyle) {
  const basePrompt = 
    "A professional fashion editorial photo combining the individual from the first image with the exact outfit and clothing style from the second image. High-end realistic styling, natural lighting, seamless integration.";
  if (!style) {
    return basePrompt;
  }
  return `${basePrompt} Rendered in a ${style} aesthetic with ultra-high detail.`;
}

export function buildApplyProductPrompt({
  productType,
  userPrompt
}: {
  productType: ProductType;
  userPrompt?: string;
}) {
  const productBehaviorPrompt = {
    clothing:
      "Apply the clothing from the product image onto the character. Replace or layer wardrobe naturally, fit it to the body and pose, preserve the same face and body identity, and keep realistic fabric folds, lighting, and shadows.",
    bag:
      "Attach the bag from the product image to the character in a natural shoulder or hand position based on the pose. Match scale, perspective, contact points, lighting, and shadows while preserving identity.",
    cosmetic:
      "Place the cosmetic product naturally in the character's hand or near the face. If appropriate, subtly show the cosmetic effect such as lipstick tone or skincare glow without changing the person's identity.",
    small_item:
      "Place the small item from the product image into the character's hand with believable grip, finger wrap, scale, perspective, lighting, and shadows while preserving the same identity."
  } satisfies Record<ProductType, string>;

  const commonInstructions = [
    "Use the first image as the character identity reference and keep the same face, hairstyle, body shape, and skin tone.",
    "Use the second image as the exact product reference.",
    "Match the product to the character with realistic placement, scale, rotation, perspective, material response, lighting, and shadow.",
    "Maintain a photorealistic commercial fashion result and avoid changing the character's identity."
  ];

  const normalizedUserPrompt = normalizeImagePrompt(userPrompt);

  return [
    ...commonInstructions,
    productBehaviorPrompt[productType],
    normalizedUserPrompt ? `Additional direction: ${normalizedUserPrompt}.` : ""
  ]
    .filter(Boolean)
    .join(" ");
}

export function buildKolImagePrompt({
  kolName,
  identityDescription,
  signatureTraits = [],
  prompt,
  outfitPreset,
  framing,
  background,
  pose,
  lighting,
  visualStyle
}: BuildKolImagePromptInput) {
  const normalizedUserPrompt = normalizeImagePrompt(prompt);
  const normalizedBackground = normalizeImagePrompt(background);
  const normalizedPose = normalizeImagePrompt(pose);
  const normalizedLighting = normalizeImagePrompt(lighting);
  const normalizedVisualStyle = normalizeImagePrompt(visualStyle);

  const identityGuardrails = [
    `Use the provided base image as the identity reference for ${kolName}.`,
    "Keep the same face, hairstyle, body proportions, skin tone, and overall appearance.",
    "Only change outfit, background, pose, lighting, and visual style.",
    "Prioritize identity consistency and realistic anatomy."
  ];

  const sceneControls = [
    `${KOL_OUTFIT_PROMPT_MAP[outfitPreset]}.`,
    `${KOL_FRAMING_PROMPT_MAP[framing]}.`,
    normalizedBackground ? `Background: ${normalizedBackground}.` : "",
    normalizedPose ? `Pose: ${normalizedPose}.` : "",
    normalizedLighting ? `Lighting: ${normalizedLighting}.` : "",
    normalizedVisualStyle ? `Visual style: ${normalizedVisualStyle}.` : "",
    normalizedUserPrompt ? `User request: ${normalizedUserPrompt}.` : ""
  ].filter(Boolean);

  const identityNotes = [
    identityDescription ? `Character look: ${identityDescription}.` : "",
    signatureTraits.length ? `Signature details: ${signatureTraits.join(", ")}.` : ""
  ].filter(Boolean);

  return [...identityGuardrails, ...identityNotes, ...sceneControls].join(" ");
}

export function buildKolImageFallbackPrompt({
  kolName,
  outfitPreset,
  framing,
  background,
  pose,
  lighting,
  visualStyle,
  prompt
}: Pick<
  BuildKolImagePromptInput,
  "kolName" | "outfitPreset" | "framing" | "background" | "pose" | "lighting" | "visualStyle" | "prompt"
>) {
  const normalizedUserPrompt = normalizeImagePrompt(prompt);
  const normalizedBackground = normalizeImagePrompt(background);
  const normalizedPose = normalizeImagePrompt(pose);
  const normalizedLighting = normalizeImagePrompt(lighting);
  const normalizedVisualStyle = normalizeImagePrompt(visualStyle);

  return [
    `Same person as the reference image for ${kolName}.`,
    "Keep the same face, hair, body shape, and identity.",
    `${KOL_OUTFIT_PROMPT_MAP[outfitPreset]}.`,
    `${KOL_FRAMING_PROMPT_MAP[framing]}.`,
    normalizedBackground ? `Background: ${normalizedBackground}.` : "",
    normalizedPose ? `Pose: ${normalizedPose}.` : "",
    normalizedLighting ? `Lighting: ${normalizedLighting}.` : "",
    normalizedVisualStyle ? `Style: ${normalizedVisualStyle}.` : "Style: realistic photo.",
    normalizedUserPrompt ? `Scene request: ${normalizedUserPrompt}.` : ""
  ]
    .filter(Boolean)
    .join(" ");
}

function normalizeImagePrompt(value?: string) {
  if (!value) {
    return "";
  }

  let normalized = value.trim();

  for (const [pattern, replacement] of VN_TO_EN_REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement);
  }

  return normalized.trim();
}

function articleFor(value: string) {
  return /^[aeiou]/i.test(value) ? "An" : "A";
}
