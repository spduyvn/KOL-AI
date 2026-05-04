export const KOL_CATEGORIES = ["news", "economy", "spa", "marketing", "other"] as const;
export const KOL_STATUSES = [
  "draft",
  "active",
  "paused",
  "under_review",
  "archived"
] as const;
export const KOL_IMAGE_OUTFIT_PRESETS = [
  "casual",
  "office",
  "gym",
  "dress",
  "seasonal_fashion",
  "custom"
] as const;
export const KOL_IMAGE_FRAMINGS = [
  "full_body",
  "half_body",
  "close_up_portrait"
] as const;
export const PRODUCT_TYPES = ["clothing", "bag", "cosmetic", "small_item"] as const;
export const IMAGE_TO_VIDEO_DURATIONS = [3, 5, 10] as const;
export const IMAGE_TO_VIDEO_MODES = ["standard", "pro", "fast"] as const;
export const SUPPORTED_LANGUAGES = ["vi", "ja"] as const;
export const CONTENT_TYPES = ["post", "caption", "script", "idea", "reply"] as const;
export const CONTENT_STATUSES = [
  "draft",
  "pending_review",
  "approved",
  "rejected",
  "published"
] as const;
export const CONTENT_PLATFORMS = [
  "facebook",
  "tiktok",
  "instagram",
  "x",
  "other"
] as const;
export const KNOWLEDGE_SOURCE_TYPES = ["url", "pdf", "document", "note"] as const;
export const KNOWLEDGE_TRUST_LEVELS = ["low", "medium", "high"] as const;
