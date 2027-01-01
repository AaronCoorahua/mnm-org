import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { check, missing } from "../installed.mjs";

test("a new library, or another version, asks to install again", () => {
  const lock = { packages: { "": { version: "1.0.0" }, "node_modules/a": { version: "1.0.0" }, "node_modules/b": { version: "2.0.0" }, "node_modules/only-mac": { version: "1.0.0", optional: true } } };
  assert.deepEqual(missing(lock, { packages: { "node_modules/a": { version: "1.0.0" }, "node_modules/b": { version: "2.0.0" } } }), []);
  assert.deepEqual(missing(lock, { packages: { "node_modules/a": { version: "0.9.0" } } }), ["node_modules/a", "node_modules/b"]);
});

test("right after npm ci nothing is missing, and without node_modules everything is", () => {
  const app = path.join(import.meta.dirname, "..");
  assert.deepEqual(check(app), []);
  assert.deepEqual(check(path.join(app, "tests")), ["everything"]);
});
