import type { Decide } from "../judge/videoJudge.js";
import { gemini } from "./gemini.js";

/**
 * One Decisions API call, made once: the SDK's own default for decisions is up to four retries, and
 * the client's `attempts: 1` does not reach it, so every call turns retries off here.
 */
export const geminiDecide: Decide = (request) => gemini.decisions.create(request, { retries: { strategy: "none" } });
