export const CONTENT_DISABLED = process.env.CONTENT_DISABLED !== "false";

export class ContentDisabledError extends Error {
  constructor() {
    super("Content features are temporarily disabled.");
    this.name = "ContentDisabledError";
  }
}

export function assertContentEnabled() {
  if (CONTENT_DISABLED) {
    throw new ContentDisabledError();
  }
}
