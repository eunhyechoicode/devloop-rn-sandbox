// Section 3 of the guide in TypeScript: one trace, one mock generation, no model cost.
import { config } from "./env.js";
import { shutdown } from "./instrumentation.js";
import {
  getActiveTraceId,
  propagateAttributes,
  startActiveObservation,
  startObservation,
} from "@langfuse/tracing";

async function main() {
  console.log(`Langfuse: ${config.baseUrl} (settings: ${config.envFile})`);
  await startActiveObservation("shot-smoke", async (root) => {
    await propagateAttributes({ sessionId: "demo-ep01", tags: ["demo"] }, async () => {
      root.update({ input: { shot_id: "sh012" } });
      const g = startObservation(
        "mock-script",
        { model: "demo-local", input: "비가 그친 골목" },
        { asType: "generation" },
      );
      g.update({ output: "물웅덩이에 간판이 비친다." });
      g.end();
      root.update({ output: { status: "ok" } });
      console.log("trace_id", getActiveTraceId());
    });
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(shutdown);
