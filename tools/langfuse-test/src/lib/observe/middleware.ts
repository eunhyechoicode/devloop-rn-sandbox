import { consoleLogger } from "./consoleLogger.js";

export type StepEvent = { name: string; ms: number; error?: unknown };
export type Middleware = { onEnd?(event: StepEvent): void; onError?(event: StepEvent): void };

/** Add a hook that runs after every generation here, e.g. a file logger or a cost recorder. */
const middlewares: Middleware[] = [consoleLogger];

export function notify(event: StepEvent): void {
  for (const middleware of middlewares) (event.error ? middleware.onError : middleware.onEnd)?.(event);
}
