/** What every model call returns, so `generation()` can record it without knowing the provider. */
export type StepResult<T> = {
  /** Handed back to the caller. */
  value: T;
  /** Recorded as the generation's output in Langfuse. */
  output: unknown;
  usage?: Record<string, number>;
  metadata?: Record<string, unknown>;
};
