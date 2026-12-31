import assert from "node:assert/strict";
import { test } from "node:test";
import { groupSteps, day, duration, csvRows, fileName, humanRequest, shortDayInside } from "../lib/phrases.ts";
import type { Step } from "../lib/types.ts";

test("times that are read at a glance", () => {
  assert.deepEqual([duration(5_000), duration(165_000), duration(120_000), duration(3_900_000)], ["5 s", "2 min 45 s", "2 min", "1 h 5 min"]);
  const today = new Date("2026-12-27T15:00:00").getTime();
  assert.deepEqual([day("2026-12-27", today), day("2026-12-26", today), day("2026-12-28", today), day("no", today)], ["Today", "Yesterday", "Tomorrow", ""]);
});

test("names and requests without internal keys", () => {
  assert.equal(humanRequest("/prospect 3 in Lima"), "Find customers: 3 in Lima");
  assert.equal(fileName("drafts/2026-12-27-email-acamar.md"), "Email acamar");
  assert.equal(fileName("sales/customers.csv"), "Customer list");
});

test("joins equal steps in a row, not those of another agent", () => {
  const p = (id: string, type: Step["type"], agent: Step["agent"] = "coordinator"): Step => ({ id, t: 0, agent: agent, type: type, text: id });
  assert.deepEqual(groupSteps([p("a", "read"), p("b", "read"), p("c", "read", "sales"), p("d", "thought"), p("e", "thought")]).map((g) => g.text), ["Read 2 files", "c", "d", "e"]);
});

test("a CSV with commas, quotes and line breaks inside", () => {
  assert.deepEqual(csvRows('a,b\r\n"x, ""y""","1\n2"\n\n'), [["a", "b"], ['x, "y"', "1\n2"]]);
});

test("in the middle of a sentence only today, tomorrow and yesterday are lowercase", () => {
  const now = new Date(2026, 11, 31, 9).getTime();
  assert.deepEqual(["2026-12-31", "2027-01-01", "2027-01-04", ""].map((d) => shortDayInside(d, now)), ["today", "tomorrow", "Jan 4", ""]);
});
