import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

type LogLevel = "info" | "error";

export async function writeAppLog(
  name: string,
  payload: Record<string, unknown>,
  level: LogLevel = "info"
) {
  try {
    const logsDir = join(process.cwd(), "logs");
    await mkdir(logsDir, { recursive: true });

    const logLine = JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      ...payload
    });

    await appendFile(join(logsDir, `${name}.jsonl`), `${logLine}\n`, "utf8");
  } catch (error) {
    console.error("[FILE_LOGGER_ERROR]", {
      name,
      message: error instanceof Error ? error.message : "Unknown logger error"
    });
  }
}
