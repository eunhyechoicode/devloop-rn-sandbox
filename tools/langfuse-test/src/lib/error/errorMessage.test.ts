import assert from "node:assert/strict";
import { test } from "node:test";
import { errorMessage } from "./errorMessage.js";

test("an Error gives its message, any other thrown value its text", () => {
  assert.equal(errorMessage(new TypeError("network down")), "network down");
  assert.equal(errorMessage("boom"), "boom");
  assert.equal(errorMessage(undefined), "undefined");
  assert.equal(errorMessage({ message: "not an Error" }), "[object Object]");
});
