import "../env/env.js";
import type { Video } from "../gemini/geminiVideo.js";

// Videos up to this size are also uploaded to Langfuse so they play in the trace view.
const MAX_BYTES = Number(process.env.LF_MEDIA_MAX_BYTES ?? 10 * 1024 * 1024);

/** A data URI in a generation's output is picked up by the Langfuse SDK and uploaded as media. */
export function mediaField(video: Video, bytes: number): string {
  if (bytes > MAX_BYTES) return "skipped: larger than LF_MEDIA_MAX_BYTES";
  return `data:${video.mime};base64,${video.base64}`;
}
