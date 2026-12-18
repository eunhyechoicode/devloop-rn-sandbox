import assert from "node:assert/strict";
import { test } from "node:test";
import { checkVideoFile, compareVideo, fileCheckLine } from "./checkVideoFile.js";

const requested = { resolution: "360p", duration: "5s" };
const probe = (width: number, height: number, durationSeconds: number) => ({ hasVideo: true, width, height, durationSeconds });

test("comparison: the shorter side is the resolution (landscape and portrait); duration within 0.5 s", () => {
  for (const measured of [probe(640, 360, 5), probe(360, 640, 5.5), probe(640, 360, 4.5)]) assert.deepEqual(compareVideo(measured, requested), []);
  assert.deepEqual(compareVideo(probe(1280, 720, 5.6), requested), ["1280x720 is not 360p", "5.6s is not 5s (±0.5s)"]);
  assert.deepEqual(compareVideo({ hasVideo: false }, requested), ["no video stream"]);
  assert.deepEqual(compareVideo(probe(640, 360, 5), { resolution: "SD", duration: "five" }), [
    'requested resolution "SD" not understood',
    'requested duration "five" not understood',
  ]);
});

test("a failed probe is a failed check with its line, never a throw", async () => {
  const failed = (error: object) => checkVideoFile("video.mp4", requested, async () => Promise.reject(error));
  const check = await failed(Object.assign(new Error("Command failed: ffprobe"), { stderr: "video.mp4: Invalid data found when processing input\n" }));
  assert.equal(fileCheckLine(check), "file check: fail (ffprobe failed: video.mp4: Invalid data found when processing input) | measured nothing | requested 360p, 5s");
  assert.deepEqual((await failed(Object.assign(new Error("Command failed"), { killed: true }))).failures, ["ffprobe failed: timed out"]);
  const passed = await checkVideoFile("video.mp4", requested, async () => JSON.stringify({ streams: [{ codec_type: "video", width: 640, height: 360 }], format: { duration: "5.000000" } }));
  assert.equal(fileCheckLine(passed), "file check: pass | measured video, 640x360, 5s | requested 360p, 5s");
});
