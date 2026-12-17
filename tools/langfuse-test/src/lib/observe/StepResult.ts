/** What every model call returns, so `generation()` can record it without knowing the provider. */
export type StepResult<T> = {
  /** Handed back to the caller. */
  value: T;
  /** Recorded as the generation's output in Langfuse. */
  output: unknown;
  usage?: Record<string, number>;
  /** Cost in USD (Langfuse `costDetails`). When left out, `generation()` derives it from the price table. */
  costDetails?: Record<string, number>;
  metadata?: Record<string, unknown>;
};
