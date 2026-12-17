import { consoleLogger } from "./consoleLogger.js";

export type StepEvent = { name: string; ms: number; error?: unknown };
export type Middleware = { onEnd?(e: StepEvent): void; onError?(e: StepEvent): void };

/** Add a hook that runs after every generation here, e.g. a file logger or a cost recorder. */
const middlewares: Middleware[] = [consoleLogger];

export function notify(e: StepEvent): void {
  for (const m of middlewares) (e.error ? m.onError : m.onEnd)?.(e);
}
