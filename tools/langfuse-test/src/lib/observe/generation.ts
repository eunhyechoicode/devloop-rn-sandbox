import "../langfuse/otel.js";
import { startObservation, type LangfuseGenerationAttributes } from "@langfuse/tracing";
import { costFromUsage } from "../cost/costFromUsage.js";
import { modelPrice } from "../cost/modelPrice.js";
import { notify } from "./middleware.js";
import type { StepResult } from "./StepResult.js";

/** One model call inside a trace: start → record the result or the error → end. */
export async function generation<T>(
  name: string,
  attrs: LangfuseGenerationAttributes,
  call: () => Promise<StepResult<T>>,
): Promise<T> {
  // Read the price before the call, so a broken price table fails before any paid request.
  const price = modelPrice(attrs.model);
  const observation = startObservation(name, attrs, { asType: "generation" });
  const started = Date.now();
  try {
    const stepResult = await call();
    const metadata = { ...attrs.metadata, ...stepResult.metadata };
    // No price or no token counts: no costDetails at all, never a cost of 0.
    const costDetails = stepResult.costDetails ?? costFromUsage(price, stepResult.usage);
    observation.update({ output: stepResult.output, usageDetails: stepResult.usage, ...(costDetails && { costDetails }), metadata });
    notify({ name, ms: Date.now() - started });
    return stepResult.value;
  } catch (error) {
    // A billed call can still fail (e.g. no text): keep whatever usage the error carries.
    const usage = (error as { usage?: Record<string, number> })?.usage;
    const costDetails = costFromUsage(price, usage);
    observation.update({ level: "ERROR", statusMessage: errorText(error), usageDetails: usage, ...(costDetails && { costDetails }) });
    notify({ name, ms: Date.now() - started, error });
    if (error instanceof Error) Object.assign(error, { step: name }); // trace() reports which step failed
    throw error;
  } finally {
    observation.end();
  }
}

const ERROR_MESSAGE_MAX_CHARS = 200;
const errorText = (error: unknown) => (error instanceof Error ? error.message.slice(0, ERROR_MESSAGE_MAX_CHARS) : "Error");
