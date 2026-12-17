import "../langfuse/otel.js";
import { startObservation, type LangfuseGenerationAttributes } from "@langfuse/tracing";
import { costFromUsage } from "../cost/costFromUsage.js";
import { modelPrice } from "../cost/modelPrice.js";
import { MILLISECONDS_PER_SECOND } from "../time/millisecondsPerSecond.js";
import type { StepResult } from "./StepResult.js";

/** What happened in one model call. Only a step with `ok: true` has a value. */
export type StepOutcome<T> = {
  name: string;
  ms: number;
  usage?: Record<string, number>;
  costDetails?: Record<string, number>;
} & ({ ok: true; value: T } | { ok: false; error: unknown });

/**
 * One model call inside a trace: start → record the result or the error → end → print one line.
 * A failed call does not throw: it comes back as an outcome with `ok: false`. A broken price table
 * still throws, before the observation starts and before any paid request.
 */
export async function runStep<T>(
  name: string,
  attrs: LangfuseGenerationAttributes,
  call: () => Promise<StepResult<T>>,
): Promise<StepOutcome<T>> {
  // Read the price before the call, so a broken price table fails before any paid request.
  const price = modelPrice(attrs.model);
  const observation = startObservation(name, attrs, { asType: "generation" });
  const started = Date.now();
  let outcome: StepOutcome<T>;
  try {
    const stepResult = await call();
    const metadata = { ...attrs.metadata, ...stepResult.metadata };
    // No price or no token counts: no costDetails at all, never a cost of 0.
    const costDetails = costFromUsage(price, stepResult.usage);
    observation.update({ output: stepResult.output, usageDetails: stepResult.usage, ...(costDetails && { costDetails }), metadata });
    outcome = { name, ms: Date.now() - started, usage: stepResult.usage, costDetails, ok: true, value: stepResult.value };
  } catch (error) {
    // A billed call can still fail (e.g. no text): keep whatever usage the error carries.
    const usage = (error as { usage?: Record<string, number> })?.usage;
    const costDetails = costFromUsage(price, usage);
    observation.update({ level: "ERROR", statusMessage: errorText(error), usageDetails: usage, ...(costDetails && { costDetails }) });
    outcome = { name, ms: Date.now() - started, usage, costDetails, ok: false, error };
  } finally {
    observation.end();
  }
  if (outcome.ok) console.log(`✓ ${name} ${seconds(outcome.ms)}`);
  else console.error(`✗ ${name} ${seconds(outcome.ms)}`);
  return outcome;
}

/** runStep for callers that want the value: a failed step throws its error, marked with the step name. */
export async function generation<T>(
  name: string,
  attrs: LangfuseGenerationAttributes,
  call: () => Promise<StepResult<T>>,
): Promise<T> {
  const outcome = await runStep(name, attrs, call);
  if (outcome.ok) return outcome.value;
  if (outcome.error instanceof Error) Object.assign(outcome.error, { step: name }); // trace() reports which step failed
  throw outcome.error;
}

const ERROR_MESSAGE_MAX_CHARS = 200;
const errorText = (error: unknown) => (error instanceof Error ? error.message.slice(0, ERROR_MESSAGE_MAX_CHARS) : "Error");
const seconds = (ms: number) => `${(ms / MILLISECONDS_PER_SECOND).toFixed(1)}s`;
