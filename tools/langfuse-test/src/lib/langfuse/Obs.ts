/** An observation as the Langfuse observations API returns it, with the fields these scripts read. */
export type Obs = {
  id: string;
  traceId: string;
  type: string;
  name: string;
  parentObservationId?: string | null;
  model?: string | null;
  metadata?: Record<string, unknown> | null;
  /** Only with the "time" field group. */
  startTime?: string;
  /** Only with the "io" field group; arrives as a raw string, parsed by fetchObservations. */
  input?: unknown;
  /** Only with the "io" field group; Langfuse returns it as a raw string. */
  output?: string | null;
  environment?: string | null;
};
/** The span name Langfuse gives each item of an experiment run. */
export const ITEM_SPAN_NAME = "experiment-item-run";
export const GENERATION_TYPE = "GENERATION";
