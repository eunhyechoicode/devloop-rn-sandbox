import type { Middleware } from "./middleware.js";

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

/** Prints one line per generation: `✓ render-video 19.9s`. */
export const consoleLogger: Middleware = {
  onEnd: (event) => console.log(`✓ ${event.name} ${seconds(event.ms)}`),
  onError: (event) => console.error(`✗ ${event.name} ${seconds(event.ms)}`),
};
