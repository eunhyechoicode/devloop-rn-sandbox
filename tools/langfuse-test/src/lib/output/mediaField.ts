import "../env/env.js";
import type { Video } from "../gemini/geminiVideo.js";

// Videos up to this size are also uploaded to Langfuse so they play in the trace view.
// Checked when this module is loaded, so a bad value stops gemini-video before any paid call.
const MAX_BYTES = parseMaxBytes(process.env.LF_MEDIA_MAX_BYTES);

function parseMaxBytes(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return 10 * 1024 * 1024;
  const value = raw.trim();
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new Error(
      `LF_MEDIA_MAX_BYTES must be a whole number of bytes (e.g. 10485760), got "${value}"`,
    );
  }
  return Number(value);
}

/** A data URI in a generation's output is picked up by the Langfuse SDK and uploaded as media. */
export function mediaField(video: Video, bytes: number): string {
  if (bytes > MAX_BYTES) return "skipped: larger than LF_MEDIA_MAX_BYTES";
  return `data:${video.mime};base64,${video.base64}`;
}
