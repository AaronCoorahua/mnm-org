import assert from "node:assert/strict";
import { test } from "node:test";
import { startable } from "../lib/today.ts";
import { ROUTINES, whenItRuns, nextRun, unattended, isDue } from "../lib/routines.ts";
import type { Org, Task, Job } from "../lib/types.ts";

const at = (d: number, h: number, m = 0) => new Date(2027, 0, d, h, m); // Jan 4, 2027 is a Monday
const daily = { enabled: true, days: [1, 2, 3, 4, 5], clock: "07:15" }, monday = { enabled: true, days: [1], clock: "07:00" };

test("each routine runs once, and only the weekly ones are made up for on another day", () => {
  assert.ok(!isDue(daily, at(1, 9).getTime(), at(4, 7, 14)), "it is not time yet");
  assert.ok(isDue(daily, 0, at(4, 7, 15)) && isDue(daily, 0, at(4, 22)));
  assert.ok(!isDue(daily, at(4, 9).getTime(), at(4, 10)), "it already ran today");
  assert.ok(isDue(daily, at(4, 9).getTime(), at(5, 8)), "the next day, again");
  assert.ok(!isDue(daily, 0, at(9, 12)), "Friday’s is not made up for on Saturday");
  assert.ok(isDue(monday, 0, at(6, 9)), "it missed Monday: it runs on Wednesday");
  assert.ok(!isDue(monday, at(6, 9).getTime(), at(7, 9)), "and it does not repeat");
  assert.ok(!isDue({ ...monday, enabled: false }, 0, at(4, 9)));
  assert.ok(!isDue(monday, at(4, 8).getTime(), at(4, 9)), "turned on after its time: it waits for the next one");
  assert.equal(nextRun(monday, at(4, 8)), at(11, 7).getTime());
  assert.equal(nextRun({ ...monday, days: [] }, at(4, 8)), undefined);
  assert.deepEqual([[1, 2, 3, 4, 5], [1], [2, 4]].map(whenItRuns), ["Monday to Friday", "Every Monday", "Every Tuesday and Thursday"]);
});

const task = (x: Partial<Task>): Task => ({ id: "1", title: "x", assignee: "sales", requester: "coordinator", status: "todo", start: "2027-01-04", due: "2027-01-04", depends_on: "", brief: "", note: "", result: "", job: "", finished: "", created: "", fixed: "no", decide: "yes", about: "", ...x });
const org = (x: object) => ({ tasks: [], today: "2027-01-04", drafts: [], customers: [], ...x }) as unknown as Org;

test("a task follows another agent’s on its own, but waits for the person", () => {
  const ready = { id: "a", status: "done", files: ["drafts/b.md"] } as Job;
  const ts = [task({ id: "1", status: "review", job: "a" }), task({ id: "2", depends_on: "1" }), task({ id: "3", assignee: "owner" }), task({ id: "4", depends_on: "3" }), task({ id: "5", start: "2027-01-05" }), task({ id: "6", job: "failed" })];
  assert.deepEqual(startable(org({ tasks: ts }), [ready]).map((t) => t.id), ["2"]);
  assert.deepEqual(startable(org({ tasks: ts, drafts: [{ file: "b.md", header: {} }] }), [ready]), [], "if it left a text to approve, it waits");
});

test("the check-in is skipped if there is already work or a lot to review", () => {
  const notNeeded = ROUTINES.find((r) => r.id === "check-in")!.notNeeded!;
  assert.equal(notNeeded(org({ tasks: [task({}), task({ assignee: "owner" }), task({ start: "2027-01-05" })] }), 2), undefined);
  assert.ok(notNeeded(org({ tasks: [task({}), task({}), task({})] }), 0) && notNeeded(org({}), 10) && !notNeeded(org({}), 9));
});

test("spends nothing on following up what is already prepared", () => {
  const a = { company: "Acamar", stage: "to_contact", next_date: "2027-01-04" }, notNeeded = ROUTINES.find((r) => r.id === "follow-up")!.notNeeded!;
  assert.equal(notNeeded(org({ customers: [a] }), 0), undefined);
  assert.ok(notNeeded(org({ customers: [a], drafts: [{ header: { company: "ACAMAR" } }] }), 0));
  assert.ok(notNeeded(org({ customers: [a], tasks: [task({ brief: "/email Acamar" })] }), 0));
  assert.equal(unattended(org({ customers: [{ ...a, stage: "lost" }, { ...a, next_date: "" }] })).length, 0);
});
