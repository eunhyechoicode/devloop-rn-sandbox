import type { LangfuseGeneration } from "@langfuse/tracing";

/** What a score step needs about one finished generation, the same values score-run reads back. */
export type GenerationRef = { observationId: string; traceId: string; startTime: string; environment?: string };

/** The span attribute the Langfuse SDK sets from the propagated environment (sdk-experiment in experiments). */
const ENVIRONMENT_ATTRIBUTE = "langfuse.environment";

/**
 * `startTime` is the one Date the observation was started with: Langfuse keeps milliseconds, so its
 * ISO string is exactly the start time the API returns later. Without a propagated environment the
 * exporter uses LANGFUSE_TRACING_ENVIRONMENT, so that is the fallback here too.
 */
export function generationRef(observation: Pick<LangfuseGeneration, "id" | "traceId" | "otelSpan">, startTime: Date): GenerationRef {
  const attributes = (observation.otelSpan as { attributes?: Record<string, unknown> }).attributes;
  const environment = attributes?.[ENVIRONMENT_ATTRIBUTE] ?? process.env.LANGFUSE_TRACING_ENVIRONMENT;
  const base = { observationId: observation.id, traceId: observation.traceId, startTime: startTime.toISOString() };
  return typeof environment === "string" && environment ? { ...base, environment } : base;
}
