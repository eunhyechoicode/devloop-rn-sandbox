import assert from "node:assert/strict";
import { test } from "node:test";
import { isNotFound } from "./isNotFound.js";

const withStatus = (statusCode: number, message = "failed") => Object.assign(new Error(message), { statusCode });

test("by default only the status code 404 means missing", () => {
  assert.equal(isNotFound(withStatus(404)), true);
  assert.equal(isNotFound(withStatus(500)), false);
  assert.equal(isNotFound(new Error("Not Found")), false);
  assert.equal(isNotFound(withStatus(400, "prompt not found")), false);
});

test("with orMessage, an error text naming 404 or not found also means missing", () => {
  const options = { orMessage: true };
  assert.equal(isNotFound(withStatus(404), options), true);
  for (const message of ["Not Found", "notfound", "HTTP 404", "prompt NOT FOUND"]) {
    assert.equal(isNotFound(new Error(message), options), true, message);
  }
  assert.equal(isNotFound(withStatus(400, "prompt not found"), options), true);
  assert.equal(isNotFound(withStatus(500, "server error"), options), false);
  assert.equal(isNotFound("Status code: 404", options), true);
});

test("null and undefined throw a TypeError in both modes", () => {
  for (const error of [null, undefined]) {
    for (const options of [{}, { orMessage: true }]) {
      assert.throws(() => isNotFound(error, options), TypeError, `${error} ${JSON.stringify(options)}`);
    }
  }
});
