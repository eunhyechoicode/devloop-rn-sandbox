// Tracing starts where a script imports runScript or trace, not here: this file loads without a
// settings file, so runStep has a unit test.
import { startObservation, type LangfuseGeneration, type LangfuseGenerationAttributes } from "@langfuse/tracing";
import { costFromUsage } from "../cost/costFromUsage.js";
import { modelPrice } from "../cost/modelPrice.js";
import type { ModelPrice } from "../cost/readPriceTable.js";
import { MILLISECONDS_PER_SECOND } from "../time/millisecondsPerSecond.js";
import { generationRef, type GenerationRef } from "./GenerationRef.js";
import type { StepResult } from "./StepResult.js";

/** What happened in one model call. Only a step with `ok: true` has a value. */
export type StepOutcome<T> = {
  name: string;
  /** The generation's IDs and start time, so a score step can score it without reading it back. */
  generation: GenerationRef;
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
  // Read before the call, so a broken price table fails before any paid request. Callers leave it
  // out and get the model's price from the table; a test passes a fixed one.
  price: ModelPrice | undefined = modelPrice(attrs.model),
): Promise<StepOutcome<T>> {
  const startTime = new Date();
  const observation = startObservation(name, attrs, { asType: "generation", startTime });
  const step: StepContext = { name, observation, price, started: startTime.getTime(), generation: generationRef(observation, startTime) };
  let outcome: StepOutcome<T>;
  try {
    const stepResult = await call();
    outcome = recordSuccess(step, attrs.metadata, stepResult);
  } catch (error) {
    outcome = recordError(step, error);
  } finally {
    observation.end();
  }
  printStepLine(outcome);
  return outcome;
}

/** What recordSuccess and recordError need about the running step. */
type StepContext = { name: string; observation: LangfuseGeneration; price: ModelPrice | undefined; started: number; generation: GenerationRef };

/** The one success update. If it throws, runStep records the error instead. */
function recordSuccess<T>(step: StepContext, attrsMetadata: LangfuseGenerationAttributes["metadata"], stepResult: StepResult<T>): StepOutcome<T> {
  const metadata = { ...attrsMetadata, ...stepResult.metadata };
  // No price or no token counts: no costDetails at all, never a cost of 0.
  const costDetails = costFromUsage(step.price, stepResult.usage);
  step.observation.update({ output: stepResult.output, usageDetails: stepResult.usage, ...(costDetails && { costDetails }), metadata });
  return { name: step.name, generation: step.generation, ms: Date.now() - step.started, usage: stepResult.usage, costDetails, ok: true, value: stepResult.value };
}

/** The one error update. */
function recordError<T>(step: StepContext, error: unknown): StepOutcome<T> {
  // A billed call can still fail (e.g. no text): keep whatever usage the error carries.
  const usage = (error as { usage?: Record<string, number> })?.usage;
  const costDetails = costFromUsage(step.price, usage);
  step.observation.update({ level: "ERROR", statusMessage: errorText(error), usageDetails: usage, ...(costDetails && { costDetails }) });
  return { name: step.name, generation: step.generation, ms: Date.now() - step.started, usage, costDetails, ok: false, error };
}

/** Printed after the observation has ended. */
function printStepLine(outcome: StepOutcome<unknown>): void {
  if (outcome.ok) console.log(`✓ ${outcome.name} ${seconds(outcome.ms)}`);
  else console.error(`✗ ${outcome.name} ${seconds(outcome.ms)}`);
}

/** runStep for callers that want the value: a failed step throws its error, marked with the step name. */
export async function generation<T>(
  name: string,
  attrs: LangfuseGenerationAttributes,
  call: () => Promise<StepResult<T>>,
): Promise<T> {
  return stepValue(await runStep(name, attrs, call));
}

/** The value of a step, or its error thrown with the step's name, as generation() does. */
export function stepValue<T>(outcome: StepOutcome<T>): T {
  if (outcome.ok) return outcome.value;
  if (outcome.error instanceof Error) Object.assign(outcome.error, { step: outcome.name }); // trace() reports which step failed
  throw outcome.error;
}

const ERROR_MESSAGE_MAX_CHARS = 200;
const errorText = (error: unknown) => (error instanceof Error ? error.message.slice(0, ERROR_MESSAGE_MAX_CHARS) : "Error");
const seconds = (ms: number) => `${(ms / MILLISECONDS_PER_SECOND).toFixed(1)}s`;
