import "../env/env.js";
import type { Video } from "../gemini/geminiVideo.js";

// Videos up to this size are also uploaded to Langfuse so they play in the trace view.
// Checked when this module is loaded, so a bad value stops gemini-video before any paid call.
const MAX_BYTES_ENV = "LF_MEDIA_MAX_BYTES";
const BYTES_PER_KIBIBYTE = 1024;
const DEFAULT_MAX_MEBIBYTES = 10;
const MAX_BYTES = parseMaxBytes(process.env[MAX_BYTES_ENV]);

function parseMaxBytes(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return DEFAULT_MAX_MEBIBYTES * BYTES_PER_KIBIBYTE * BYTES_PER_KIBIBYTE;
  const value = raw.trim();
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new Error(
      `${MAX_BYTES_ENV} must be a whole number of bytes (e.g. 10485760), got "${value}"`,
    );
  }
  return Number(value);
}

/** A data URI in a generation's output is picked up by the Langfuse SDK and uploaded as media. */
export function mediaField(video: Video, bytes: number): string {
  if (bytes > MAX_BYTES) return `skipped: larger than ${MAX_BYTES_ENV}`;
  return `data:${video.mime};base64,${video.base64}`;
}
