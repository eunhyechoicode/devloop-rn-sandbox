import { MILLISECONDS_PER_SECOND } from "../time/millisecondsPerSecond.js";
import type { Middleware } from "./middleware.js";

const seconds = (ms: number) => `${(ms / MILLISECONDS_PER_SECOND).toFixed(1)}s`;

/** Prints one line per generation: `✓ render-video 19.9s`. */
export const consoleLogger: Middleware = {
  onEnd: (event) => console.log(`✓ ${event.name} ${seconds(event.ms)}`),
  onError: (event) => console.error(`✗ ${event.name} ${seconds(event.ms)}`),
};
