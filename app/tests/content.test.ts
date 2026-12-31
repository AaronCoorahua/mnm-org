import assert from "node:assert/strict";
import { test } from "node:test";
import { progress, perWeek, pieceLeaves } from "../lib/content.ts";
import type { Draft, Piece, Task } from "../lib/types.ts";

const piece = (x: Partial<Piece>) => ({ id: "1", hook: "g", date: "", published_on: "", result: "", task: "", status: "planned", format: "post", ...x }) as Piece;
const today = "2026-12-30"; // Wednesday

test("the calendar starts this week, and what is overdue stays in sight", () => {
  const s = perWeek([piece({ id: "1", date: "2027-01-05" }), piece({ id: "2", date: "2026-12-22" }), piece({ id: "3", date: "2026-12-21", published_on: "2026-12-23", status: "published" }), piece({ id: "4", status: "idea" }), piece({ id: "5", date: "2027-01-04", status: "discarded" })], today);
  assert.deepEqual(s.map((x) => [x.monday, x.pieces.map((p) => p.id)]), [["2026-12-28", ["2"]], ["2027-01-04", ["1"]], ["2026-12-21", ["3"]]]);
  assert.deepEqual(perWeek([], today), [{ monday: "2026-12-28", pieces: [] }]);
});

test("how each piece is going", () => {
  const b = { file: "a.md", header: { piece: "1" } } as unknown as Draft, x = { tasks: [{ id: "7", status: "doing", job: "" } as Task], drafts: [], today };
  assert.equal(progress(piece({ date: "2027-01-05" }), x), "to_start");
  assert.equal(progress(piece({ date: "2027-01-05", task: "7" }), x), "doing");
  assert.equal(progress(piece({ date: "2026-12-29" }), x), "overdue");
  assert.equal(progress(piece({ date: "2026-12-29" }), { ...x, drafts: [b] }), "ready");
  assert.equal(progress(piece({ status: "published", published_on: "2026-12-29" }), x), "published");
  assert.equal(progress(piece({ status: "published", published_on: "2026-12-28" }), x), "needs_telling");
  assert.deepEqual(["2026-12-30", "2026-12-31", "2027-01-05"].map((date) => pieceLeaves(b, [piece({ date: date })], today)), ["Publish it today", "Goes out tomorrow", "Goes out on Tuesday, January 5"]);
  assert.equal(pieceLeaves(b, [], today), undefined);
});
