import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Decide } from "../judge/decideJudgment.js";
import type { StepResult } from "../observe/StepResult.js";
import type { RequestedVideo } from "../video/checkVideoFile.js";
import { VIDEO_MIME } from "../video/videoMime.js";
import type { Video } from "./geminiVideo.js";

/**
 * A real, playable H.264 MP4 of the default render: 640x360, 5 seconds, 5 black frames at 1 fps, no
 * audio, under 2 KB. Committed, so the mock needs no ffmpeg.
 */
const MOCK_VIDEO_FILE = join(dirname(fileURLToPath(import.meta.url)), "../../../fixtures/mock-video.mp4");
/** The fixed video's own resolution and duration: what a mock run checks it against, whatever the settings say. */
export const MOCK_VIDEO_REQUEST: RequestedVideo = { resolution: "360p", duration: "5s" };

/** The mock of geminiVideo: the fixed file, no call, no cost. */
export async function mockVideo(): Promise<StepResult<Video>> {
  const video = { base64: readFileSync(MOCK_VIDEO_FILE).toString("base64"), mime: VIDEO_MIME };
  return { value: video, output: null, metadata: { mock: true } };
}

const MOCK_DECISION_FILE = join(dirname(fileURLToPath(import.meta.url)), "../../../fixtures/mock-decision.json");
/** The mock judge: a fixed answer (quality level 3, so score 4) through the same parsing and score path. */
export const mockDecide: Decide = async () => JSON.parse(readFileSync(MOCK_DECISION_FILE, "utf8"));
