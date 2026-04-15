import { createHash, randomUUID } from "node:crypto";
import { extname } from "node:path";

type UploadOptions = {
  folder?: string;
  fileName?: string;
};

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  {
    folder = process.env.CLOUDINARY_FOLDER || "kol-management",
    fileName
  }: UploadOptions = {}
) {
  ensureCloudinaryConfig();

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const publicId = `${folder}/${fileName || randomUUID()}`;
  const signature = signParams({
    public_id: publicId,
    timestamp
  });

  const formData = new FormData();
  formData.append("file", new Blob([new Uint8Array(buffer)]));
  formData.append("api_key", process.env.CLOUDINARY_API_KEY!);
  formData.append("timestamp", timestamp);
  formData.append("public_id", publicId);
  formData.append("signature", signature);

  const response = await fetch(getCloudinaryUploadUrl(), {
    method: "POST",
    body: formData
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || typeof result?.secure_url !== "string") {
    throw new Error(result?.error?.message ?? "Cloudinary upload failed.");
  }

  return result.secure_url as string;
}

export async function uploadFileToCloudinary(file: File, options?: UploadOptions) {
  const buffer = Buffer.from(await file.arrayBuffer());
  return uploadBufferToCloudinary(buffer, {
    ...options,
    fileName: options?.fileName || buildUploadName(file.name)
  });
}

function ensureCloudinaryConfig() {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary is not configured on the server.");
  }
}

function getCloudinaryUploadUrl() {
  return `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`;
}

function signParams(params: Record<string, string>) {
  const serialized = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

  return createHash("sha1")
    .update(`${serialized}${process.env.CLOUDINARY_API_SECRET}`)
    .digest("hex");
}

function buildUploadName(name: string) {
  const extension = extname(name);
  const baseName = extension ? name.slice(0, -extension.length) : name;
  const normalizedBaseName = baseName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

  return `${normalizedBaseName || "upload"}-${Date.now()}`;
}
