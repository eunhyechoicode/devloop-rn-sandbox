import type { Decisions } from "@google/genai";
import { geminiUsage } from "../gemini/geminiUsage.js";
import type { StepResult } from "../observe/StepResult.js";
import { VIDEO_MIME } from "../video/videoMime.js";
import { judgeRequest } from "./judgeRequest.js";
import { parseJudgment, type VideoJudgment } from "./parseJudgment.js";

export type Decide = (request: Decisions.CreateDecisionRequest) => Promise<Decisions.CreateDecisionResponse>;

/** The judge call as a step result. Usage is read first: an unusable answer was still billed, so its error carries the usage. */
export async function decideJudgment(decide: Decide, scene: string, base64: string): Promise<StepResult<VideoJudgment>> {
  const response = await decide(judgeRequest(scene, { base64, mime: VIDEO_MIME }));
  const usage = geminiUsage(response.usage?.total_input_tokens, 0);
  try {
    const judgment = parseJudgment(response);
    return { value: judgment, output: judgment, usage };
  } catch (error) {
    throw Object.assign(error as Error, { usage });
  }
}
