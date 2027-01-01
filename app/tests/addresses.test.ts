import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const app = path.join(import.meta.dirname, "..");
const code = ["app", "components", "lib"].flatMap((d) => readdirSync(path.join(app, d), { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => ({ name: `${d}/${f}`, text: readFileSync(path.join(app, d, f), "utf8") })));

/** A link that says ?b= opens nothing if the screen reads ?draft=, and nobody notices until they click it. */
test("every link says what the screen it goes to reads", () => {
  const read = new Set(code.flatMap(({ text }) => [...text.matchAll(/\.get\("(\w+)"\)|\bview\b/g)].map((m) => m[1] ?? "view")).concat("q"));
  const wrong = code.filter(({ name }) => !name.startsWith("lib")).flatMap(({ name, text }) => [...text.matchAll(/["`]\/(?!api)[\w/]*\?(\w+)=/g)].filter((m) => !read.has(m[1])).map((m) => `${name}: ${m[0]}`));
  assert.deepEqual(wrong, []);
  assert.ok(read.has("draft") && read.has("task") && read.has("job") && !read.has("b"));
});
