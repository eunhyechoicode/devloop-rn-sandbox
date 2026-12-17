import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Video } from "../gemini/geminiVideo.js";
import { outputDir } from "./outputDir.js";

/** Write the video to outputs/<run_id>/video.mp4 and describe the file. */
export function saveVideo(runId: string, video: Video) {
  const bytes = Buffer.from(video.base64, "base64");
  const path = join(outputDir(runId), "video.mp4");
  writeFileSync(path, bytes);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { path, mime: video.mime, bytes: bytes.length, sha256 };
}
