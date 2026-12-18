import assert from "node:assert/strict";
import { test } from "node:test";
import { parseProbe, requireFfprobe } from "./ffprobe.js";

const probeJson = (streams: unknown[], format: unknown) => JSON.stringify({ streams, format });

test("ffprobe JSON: a normal file, audio only, no duration, and unreadable output", () => {
  const video = { codec_type: "video", width: 640, height: 360 };
  assert.deepEqual(parseProbe(probeJson([{ codec_type: "audio" }, video], { duration: "5.000000" })), { hasVideo: true, durationSeconds: 5, width: 640, height: 360 });
  assert.deepEqual(parseProbe(probeJson([{ codec_type: "audio" }], { duration: "5.0" })), { hasVideo: false, durationSeconds: 5, width: undefined, height: undefined });
  assert.equal(parseProbe(probeJson([video], {})).durationSeconds, undefined);
  for (const stdout of ["", "not json", "null"]) assert.throws(() => parseProbe(stdout), /unreadable ffprobe output/, stdout);
});

test("ffprobe that cannot be run stops with a message naming it and ffmpeg", async () => {
  await requireFfprobe(async () => "ffprobe version 8");
  await assert.rejects(requireFfprobe(async () => Promise.reject(new Error("spawn ffprobe ENOENT"))), /ffprobe could not be run\..*install ffmpeg, which ships ffprobe/);
});
