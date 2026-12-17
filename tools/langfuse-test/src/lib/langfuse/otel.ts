// OpenTelemetry setup that sends spans to Langfuse. Starts on import.
import { config } from "../env/env.js";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { LangfuseSpanProcessor } from "@langfuse/otel";

const { baseUrl, publicKey, secretKey } = config;
const processor = new LangfuseSpanProcessor({ baseUrl, publicKey, secretKey });
const sdk = new NodeSDK({ spanProcessors: [processor] });
sdk.start();

/** Short-lived scripts must call this, or buffered spans are lost. */
export const shutdown = () => sdk.shutdown();

/** Send every finished span now, e.g. before checking what reached Langfuse. */
export const flush = () => processor.forceFlush();
