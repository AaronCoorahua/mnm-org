import assert from "node:assert/strict";
import { test } from "node:test";
import { progress, perWeek, pieceLeaves, readableSources } from "../lib/content.ts";
import type { Draft, Job, Piece, Task } from "../lib/types.ts";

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

test("a video is ready when the video is there, not when its text is", () => {
  const b = (attachment?: string) => ({ file: "a.md", header: { piece: "1", ...(attachment && { attachment }) } }) as unknown as Draft;
  const p = piece({ format: "video", date: "2027-01-05", task: "7" }), files = ["videos/a/a.mp4"], x = { tasks: [{ id: "7", status: "todo", job: "" } as Task], files, today };
  assert.equal(progress(p, { ...x, drafts: [b("videos/a/a.mp4")] }), "ready");
  assert.equal(progress(p, { ...x, drafts: [b("videos/b/b.mp4")] }), "no_video");
  assert.equal(progress(p, { ...x, drafts: [b()] }), "no_video");
  assert.equal(progress({ ...p, format: "post" }, { ...x, drafts: [b()] }), "ready");
  const jobs = [{ id: "j", status: "done", files: ["videos/a/a.mp4"] }] as unknown as Job[];
  assert.equal(progress(p, { ...x, tasks: [{ id: "7", status: "doing", job: "j" } as Task], drafts: [], jobs }), "no_text");
  assert.equal(progress(p, { ...x, tasks: [{ id: "7", status: "doing", job: "" } as Task], drafts: [b()] }), "doing");
});

test("sources are for reading: links stay, files of the company open and paths from elsewhere go", () => {
  const files = ["sales/profiles/x.md"], read = (t: string) => readableSources(t, files);
  assert.deepEqual(read("../shop/backend/rules/list.yaml; https://a.example/b/C%C3%B1o_1/01_A(x).pdf"), ["https://a.example/b/C%C3%B1o_1/01_A(x).pdf"]);
  assert.deepEqual(read("sales/profiles/x.md"), ["`sales/profiles/x.md`"]);
  assert.deepEqual(read("`sales/profiles/x.md`"), ["`sales/profiles/x.md`"]);
  assert.deepEqual(read("What a customer asked on Tuesday (notes/old/a.md)"), ["What a customer asked on Tuesday"]);
  assert.deepEqual(read("Rule PE.01.39, 1/2.5; shop.example/a/b.html"), ["Rule PE.01.39, 1/2.5", "shop.example/a/b.html"]);
  assert.deepEqual(read(""), []);
});
