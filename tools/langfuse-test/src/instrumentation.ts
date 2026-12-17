// OpenTelemetry setup that sends spans to Langfuse. Import after ./env.js.
import { config } from "./env.js";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { LangfuseSpanProcessor } from "@langfuse/otel";

export const sdk = new NodeSDK({
  spanProcessors: [
    new LangfuseSpanProcessor({
      baseUrl: config.baseUrl,
      publicKey: config.publicKey,
      secretKey: config.secretKey,
    }),
  ],
});
sdk.start();

/** Short-lived scripts must call this, or buffered spans are lost. */
export async function shutdown(): Promise<void> {
  await sdk.shutdown();
}
