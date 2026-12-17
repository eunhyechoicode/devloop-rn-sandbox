// The one Gemini client. v1beta because the Interactions API (video) only exists there.
import { config } from "../env/env.js";
import { GoogleGenAI } from "@google/genai";
import { GEMINI_API_KEY_ENV } from "./geminiApiKeyEnv.js";

if (!config.geminiApiKey) throw new Error(`${GEMINI_API_KEY_ENV} is missing in ${config.envFile}`);

// attempts: 1 = no retry. Every call is made exactly once, so a paid call never repeats by itself.
export const gemini = new GoogleGenAI({
  apiKey: config.geminiApiKey,
  apiVersion: "v1beta",
  httpOptions: { retryOptions: { attempts: 1 } },
});
