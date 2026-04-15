import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { isCloudinaryConfigured, uploadBufferToCloudinary } from "@/lib/cloudinary";
import { getUploadsDir } from "@/lib/upload-storage";

export async function persistGeneratedImage({
  sourceUrl,
  format,
  folder
}: {
  sourceUrl: string;
  format: string;
  folder: string;
}) {
  const response = await fetch(sourceUrl);

  if (!response.ok) {
    throw new Error("Unable to download generated image.");
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const extension = extname(new URL(sourceUrl).pathname) || `.${format}`;
  const fileName = `${Date.now()}-${randomUUID()}${extension}`;

  if (isCloudinaryConfigured()) {
    return uploadBufferToCloudinary(buffer, {
      folder,
      fileName: fileName.replace(extension, "")
    });
  }

  const uploadsDir = join(getUploadsDir(), folder);
  await mkdir(uploadsDir, { recursive: true });
  await writeFile(join(uploadsDir, fileName), buffer);

  return `/uploads/${folder}/${fileName}`.replace(/\\/g, "/");
}
