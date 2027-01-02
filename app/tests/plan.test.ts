import assert from "node:assert/strict";
import { test } from "node:test";
import { FROM_PLAN, humanRequest } from "../lib/phrases.ts";
import { closesAlone, column, wakes, weekdayOf, owner, between, lacks, lists, range, withoutRepeats, addDays } from "../lib/plan.ts";
import type { Step, Task } from "../lib/types.ts";

const t = (x: Partial<Task>): Task => ({ id: "1", title: "x", assignee: "sales", requester: "coordinator", status: "todo", start: "2026-12-28", due: "2026-12-29", depends_on: "", brief: "", note: "", result: "", job: "", finished: "", created: "", fixed: "no", decide: "yes", about: "", ...x });

test("the job of a task tells its column", () => {
  const x = t({ status: "doing", job: "a" });
  for (const [status, col] of [["running", "doing"], ["done", "review"], ["failed", "todo"], ["stopped", "todo"]] as const) assert.equal(column(x, [{ id: "a", status: status }]), col);
  assert.equal(column(t({ status: "doing" })), "doing");
  assert.equal(column(t({ status: "done", job: "a" }), [{ id: "a", status: "running" }]), "done");
});

test("internal work closes on its own; what goes out, money and what the owner asked for waits for them", () => {
  const job = (files: string[], detail = "") => ({ files, turns: [{ request: "x", t: 0, steps: detail ? [{ id: "1", t: 0, agent: "sales", type: "noted", text: "", detail } as Step] : [] }] });
  const inside = t({ status: "doing", decide: "no" });
  assert.ok(closesAlone(inside, job(["sales/profiles/a.md"], 'python scripts/org.py add customers "A"')));
  assert.ok(!closesAlone({ ...inside, decide: "yes" }, job([])));
  for (const x of [{ requester: "owner" }, { assignee: "finance" }, { assignee: "owner" }] as const) assert.ok(!closesAlone({ ...inside, ...x }, job([])));
  for (const f of ["drafts/a.md", "videos/a/index.html", "company/goals.md", "finance/plan.md"]) assert.ok(!closesAlone(inside, job([f])), f);
  assert.ok(!closesAlone(inside, job([], 'python scripts/org.py add cash "Cloud"')));
});

test("only those of an agent that are due and wait for nobody are ready", () => {
  const ts = [t({ id: "1", assignee: "owner" }), t({ id: "2", depends_on: "1" }), t({ id: "3" }), t({ id: "4", start: "2027-01-04", due: "2027-01-04" }), t({ id: "5", depends_on: "6" }), t({ id: "6", status: "done" })];
  assert.deepEqual(lists(ts, "2026-12-28").map((x) => x.id), ["3", "5"]);
  assert.deepEqual(lacks(ts[1], ts).map((x) => x.id), ["1"]);
});

test("when one finishes, the one waiting only for it goes next, unless its date matters", () => {
  const far = { start: "2027-01-04", due: "2027-01-06" };
  const ts = [t({ id: "1" }), t({ id: "2", depends_on: "1", ...far }), t({ id: "3", depends_on: "1", fixed: "yes", ...far }), t({ id: "4", depends_on: "1,5", ...far }), t({ id: "5" }), t({ id: "6", depends_on: "1", fixed: "yes" })];
  assert.deepEqual(wakes("1", ts, "2026-12-28").map((x) => x.id), ["2", "6"]);
});

test("days cross months and years, and the calendar goes from Monday to Sunday", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(between("2026-12-28", "2027-01-04"), 7);
  assert.equal(weekdayOf("2026-12-28"), 0);
  const r = range([t({ start: "2026-12-24", due: "2027-02-10" })], "2026-12-27");
  assert.deepEqual([r[0], r.at(-1), r.length % 7], ["2026-12-21", "2027-02-14", 0]);
});

test("knows whose each file is and does not repeat a handover", () => {
  assert.deepEqual(["sales/profiles/a.md", "drafts/2026-12-27-correo-frio-x.md", "drafts/2026-12-27-post-x.md", "weeks/2026-12-28/growth.md", "weeks/2026-12-28/plan.md", "company/goals.md", "videos/x/script.csv"].map(owner), ["sales", "sales", "growth", "growth", "coordinator", undefined, "video"]);
  const p = { from: "sales", to: "growth", what: "x" } as const;
  assert.deepEqual(withoutRepeats([{ ...p, t: 1000 }, { ...p, t: 2000 }]).map((x) => x.t), [2000]);
});

test("a request from the plan is shown without what the app adds", () => assert.equal(humanRequest(`/email Ana${FROM_PLAN} task 2`), "Write an email: Ana"));
