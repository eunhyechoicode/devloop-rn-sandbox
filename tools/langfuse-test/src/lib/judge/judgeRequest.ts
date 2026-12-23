import type { Decisions } from "@google/genai";
import type { Video } from "../gemini/geminiVideo.js";
import { QUALITY_LEVELS, QUALITY_QUESTION, YES_NO_INSTRUCTIONS } from "./judgeQuestions.js";

export const JUDGE_MODEL = "gemini-decision-2";

/** One call: the scene text, then the video inline at high media resolution, and the five questions. */
export function judgeRequest(scene: string, video: Video): Decisions.CreateDecisionRequest {
  const yesNo = Object.entries(YES_NO_INSTRUCTIONS).map(([key, instructions]) => [key, { type: "noul" as const, instructions }]);
  return {
    model: JUDGE_MODEL,
    input: [{ type: "text", text: `Scene: ${scene}` }, { type: "video", data: video.base64, mime_type: video.mime, resolution: "high" }],
    questions: {
      ...Object.fromEntries(yesNo),
      [QUALITY_QUESTION]: { type: "score", instructions: "Rate the overall quality of the video as a shot of this scene.", criteria: QUALITY_LEVELS },
    },
  };
}
