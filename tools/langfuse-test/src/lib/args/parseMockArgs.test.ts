import assert from "node:assert/strict";
import { test } from "node:test";
import { datasetSuffix } from "../datasets/datasetSuffix.js";
import { DATASET_SUFFIX_ENV } from "../datasets/datasetSuffixEnv.js";
import { mockText } from "../gemini/mockText.js";
import { mockVideo } from "../gemini/mockVideo.js";
import { MockFlag, parseMockArgs, RunMode, runTraceOptions } from "./parseMockArgs.js";

test("no argument is the paid run, --mock the mock; anything else is refused with the script's usage", () => {
  assert.equal(parseMockArgs("gemini-video", []), RunMode.Paid);
  assert.equal(parseMockArgs("gemini-video", ["--mock"]), RunMode.Mock);
  for (const argv of [["--mock", "--mock"], ["--run"], ["mock"], ["--mock", "x"]]) {
    assert.throws(() => parseMockArgs("gemini-video", argv), /Usage: gemini-video \[--mock\]$/, argv.join(" "));
  }
});

test("a mock run has its own tag and session; the paid run keeps the script tag and the default session", () => {
  assert.deepEqual(runTraceOptions("gemini-video", RunMode.Paid, "in"), { input: "in", tags: ["gemini-video"] });
  const mock = runTraceOptions("gemini-video", RunMode.Mock, "in");
  assert.deepEqual(mock.tags, ["gemini-video", "gemini-video-mock"]);
  assert.match(String(mock.sessionId), /^gemini-video-mock-[0-9a-f-]{36}$/);
});

test("the mock needs the dataset suffix, and returns fixed text without a call", async () => {
  const saved = process.env[DATASET_SUFFIX_ENV];
  delete process.env[DATASET_SUFFIX_ENV];
  assert.throws(() => datasetSuffix(MockFlag.Mock), /--mock needs LF_DATASET_SUFFIX/);
  assert.equal(datasetSuffix(), undefined);
  process.env[DATASET_SUFFIX_ENV] = "-test";
  assert.equal(datasetSuffix(MockFlag.Mock), "-test");
  if (saved === undefined) delete process.env[DATASET_SUFFIX_ENV];
  else process.env[DATASET_SUFFIX_ENV] = saved;
  assert.match((await mockText("any", "a prompt")).value, /^Mock shot for a 8-character prompt\./);
  const video = (await mockVideo()).value;
  assert.equal(video.mime, "video/mp4");
  assert.equal(Buffer.from(video.base64, "base64").subarray(4, 8).toString("latin1"), "ftyp"); // an MP4 file box
});
