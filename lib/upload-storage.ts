import { join } from "node:path";

export function getUploadsDir() {
  return process.env.MEDIA_ROOT || join(process.cwd(), "public", "uploads");
}
