import type { StepResult } from "../observe/StepResult.js";
import { MILLISECONDS_PER_SECOND } from "../time/millisecondsPerSecond.js";
import type { RequestedVideo } from "../video/checkVideoFile.js";
import { VIDEO_MIME } from "../video/videoMime.js";
import { gemini } from "./gemini.js";
import { geminiUsage } from "./geminiUsage.js";

export type Video = { base64: string; mime: string };

/** Render one video with Gemini Omni. The API answers with the whole file as base64. */
export async function geminiVideo(
  model: string,
  prompt: string,
  { resolution, duration }: RequestedVideo,
): Promise<StepResult<Video>> {
  const started = Date.now();
  const res = await gemini.interactions.create({
    model,
    input: prompt,
    response_format: { type: "video", resolution, duration },
  });
  const base64 = res.output_video?.data;
  if (!base64) throw new Error(`No video in response (status ${res.status})`);

  return {
    value: { base64, mime: res.output_video?.mime_type ?? VIDEO_MIME },
    output: null, // the caller saves the file first and records where it went
    usage: geminiUsage(res.usage?.total_input_tokens, res.usage?.total_output_tokens),
    metadata: { resolution, duration, seconds: (Date.now() - started) / MILLISECONDS_PER_SECOND, status: res.status },
  };
}
