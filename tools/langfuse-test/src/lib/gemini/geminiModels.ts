// Read after ../env/env.ts so the settings file can choose the models too.
import "../env/env.js";

export const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL ?? "gemini-3.8-flash";
export const VIDEO_MODEL = process.env.GEMINI_VIDEO_MODEL ?? "gemini-omni-1.2-flash";
