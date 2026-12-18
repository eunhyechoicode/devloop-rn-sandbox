import assert from "node:assert/strict";
import { test } from "node:test";
import { datasetSuffix } from "../datasets/datasetSuffix.js";
import { DATASET_SUFFIX_ENV } from "../datasets/datasetSuffixEnv.js";
import { mockText } from "./mockText.js";
import { parseTextArgs, TextFlag, TextMode } from "./parseTextArgs.js";

test("gemini-text: no argument is the paid call, --mock the mock; anything else is refused with the usage", () => {
  assert.equal(parseTextArgs([]), TextMode.Paid);
  assert.equal(parseTextArgs(["--mock"]), TextMode.Mock);
  for (const argv of [["--mock", "--mock"], ["--run"], ["mock"], ["--mock", "x"]]) {
    assert.throws(() => parseTextArgs(argv), /Usage: gemini-text \[--mock\]$/, argv.join(" "));
  }
});

test("the mock needs the dataset suffix, and returns fixed text without a call", async () => {
  const saved = process.env[DATASET_SUFFIX_ENV];
  delete process.env[DATASET_SUFFIX_ENV];
  assert.throws(() => datasetSuffix(TextFlag.Mock), /--mock needs LF_DATASET_SUFFIX/);
  assert.equal(datasetSuffix(), undefined);
  process.env[DATASET_SUFFIX_ENV] = "-test";
  assert.equal(datasetSuffix(TextFlag.Mock), "-test");
  if (saved === undefined) delete process.env[DATASET_SUFFIX_ENV];
  else process.env[DATASET_SUFFIX_ENV] = saved;
  assert.match((await mockText("any", "a prompt")).value, /^Mock shot for a 8-character prompt\./);
});
