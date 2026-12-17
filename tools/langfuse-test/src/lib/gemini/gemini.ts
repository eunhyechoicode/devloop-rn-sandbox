// The one Gemini client. v1beta because the Interactions API (video) only exists there.
import { config } from "../env/env.js";
import { GoogleGenAI } from "@google/genai";

if (!config.geminiApiKey) throw new Error(`GEMINI_API_KEY is missing in ${config.envFile}`);

export const gemini = new GoogleGenAI({ apiKey: config.geminiApiKey, apiVersion: "v1beta" });
