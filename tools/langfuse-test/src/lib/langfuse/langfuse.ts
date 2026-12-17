// The one Langfuse API client (prompts). Tracing goes through ./otel.ts instead.
import { config } from "../env/env.js";
import { LangfuseClient } from "@langfuse/client";

const { baseUrl, publicKey, secretKey } = config;
export const langfuse = new LangfuseClient({ baseUrl, publicKey, secretKey });
