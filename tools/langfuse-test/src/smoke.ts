// 1. One trace with one mock generation. No model cost (guide section 3).
import { generation } from "./lib/observe/generation.js";
import { runScript } from "./lib/observe/runScript.js";
import { trace } from "./lib/observe/trace.js";

runScript(() =>
  trace("shot-smoke", { tags: ["demo"], input: { shot_id: "sh012" } }, async () => {
    const reply = "물웅덩이에 간판이 비친다.";
    await generation("mock-script", { model: "demo-local", input: "비가 그친 골목" }, async () => ({
      value: reply,
      output: reply,
    }));
  }),
);
