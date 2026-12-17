import "../langfuse/otel.js";
import { getActiveTraceId, propagateAttributes, startActiveObservation } from "@langfuse/tracing";

type TraceOptions = { input: unknown; tags: string[]; sessionId?: string };

/** One run = one trace. `run` may return extra fields for the trace output. */
export async function trace(
  name: string,
  { input, tags, sessionId = "demo-ep01" }: TraceOptions,
  run: (traceId: string) => Promise<Record<string, unknown> | void>,
): Promise<void> {
  await startActiveObservation(name, async (root) => {
    await propagateAttributes({ sessionId, tags }, async () => {
      const traceId = getActiveTraceId() ?? "";
      console.log("trace_id", traceId);
      root.update({ input });
      try {
        root.update({ output: { status: "ok", ...(await run(traceId)) } });
      } catch (error) {
        root.update({ output: { status: "failed", step: (error as { step?: string }).step } });
        throw error;
      }
    });
  });
}
