import assert from "node:assert/strict";
import { test } from "node:test";
import { findWordForm } from "./findWordForm.js";

test("a regular form of the word is found, as written in the text", () => {
  for (const form of ["stops", "stop", "stopping", "Stopped"]) {
    assert.deepEqual(findWordForm(`The figure ${form} by the puddle.`, "stops"), { found: true, form });
  }
  assert.deepEqual(findWordForm("She is pulling a book.", "pulls"), { found: true, form: "pulling" });
  assert.deepEqual(findWordForm("He flipped the skewers.", "flips"), { found: true, form: "flipped" });
});

test("a longer word, a word containing it, a missing word or an empty word is not found", () => {
  assert.deepEqual(findWordForm("A stopwatch ticks.", "stops"), { found: false });
  assert.deepEqual(findWordForm("A pulley creaks.", "pulls"), { found: false });
  assert.deepEqual(findWordForm("Red umbrella by the backstops.", "stops"), { found: false });
  assert.deepEqual(findWordForm("The camera pushes in.", "stops"), { found: false });
  assert.deepEqual(findWordForm("stops", " "), { found: false });
});
