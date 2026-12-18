import type { StepResult } from "../observe/StepResult.js";

const MOCK_INPUT_TOKENS = 120;
const MOCK_OUTPUT_TOKENS = 80;

/** A text model call: what geminiText does, and what the mock stands in for. */
export type ModelCaller = (model: string, prompt: string) => Promise<StepResult<string>>;

/** The mock model of compare-models and gemini-text: fixed text, no call, no cost. */
export const mockText: ModelCaller = async (_model, prompt) => {
  const text = `Mock shot for a ${prompt.length}-character prompt. The camera pushes in slowly.`;
  return { value: text, output: text, usage: { input: MOCK_INPUT_TOKENS, output: MOCK_OUTPUT_TOKENS } };
};
