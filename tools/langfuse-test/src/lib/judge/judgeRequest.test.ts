import assert from "node:assert/strict";
import { test } from "node:test";
import type { Decisions } from "@google/genai";
import { judgeRequest } from "./judgeRequest.js";

test("the request: the judge model, the scene text, the video inline at high resolution, five questions", () => {
  const request = judgeRequest("A red umbrella stops.", { base64: "AAAA", mime: "video/mp4" });
  assert.equal(request.model, "gemini-decision-2");
  assert.deepEqual(request.input, [{ type: "text", text: "Scene: A red umbrella stops." }, { type: "video", data: "AAAA", mime_type: "video/mp4", resolution: "high" }]);
  assert.deepEqual(Object.entries(request.questions).map(([key, question]) => `${key}:${question.type}`), [
    "colours_match:noul", "action_matches:noul", "one_camera_move:noul", "no_glitches:noul", "overall_quality:score",
  ]);
  assert.equal((request.questions.overall_quality as Decisions.ScoreQuestion).criteria.length, 5);
});
