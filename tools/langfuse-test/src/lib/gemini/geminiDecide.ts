import type { Decide } from "../judge/decideJudgment.js";
import { gemini } from "./gemini.js";

/** One judge call may take this long (an inline 5-second video); after that it fails, and is not retried. */
const JUDGE_TIMEOUT_MS = 120_000;

/**
 * One Decisions API call, made once: the SDK's own default for decisions is up to four retries, and
 * the client's `attempts: 1` does not reach it, so every call turns retries off here.
 */
export const geminiDecide: Decide = (request) => gemini.decisions.create(request, { retries: { strategy: "none" }, timeout_ms: JUDGE_TIMEOUT_MS });
