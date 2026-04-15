import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isCloudinaryConfigured, uploadFileToCloudinary } from "@/lib/cloudinary";
import { getUploadsDir } from "@/lib/upload-storage";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_FILE_SIZE = 20 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ message: "KhÃ´ng tÃ¬m tháº¥y tá»‡p táº£i lÃªn" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ message: "Chá»‰ há»— trá»£ JPG, PNG, WEBP hoáº·c GIF" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ message: "KÃ­ch thÆ°á»›c áº£nh tá»‘i Ä‘a lÃ  20MB" }, { status: 400 });
    }

    if (isCloudinaryConfigured()) {
      const url = await uploadFileToCloudinary(file);
      return NextResponse.json({ url }, { status: 201 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploadsDir = getUploadsDir();
    await mkdir(uploadsDir, { recursive: true });

    const extension = extname(file.name) || ".png";
    const fileName = `${Date.now()}-${randomUUID()}${extension}`;
    const filePath = join(uploadsDir, fileName);

    await writeFile(filePath, buffer);

    return NextResponse.json({ url: `/uploads/${fileName}` }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "KhÃ´ng thá»ƒ táº£i áº£nh lÃªn" }, { status: 500 });
  }
}
