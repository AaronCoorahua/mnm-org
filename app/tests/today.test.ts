import assert from "node:assert/strict";
import { test } from "node:test";
import { field, modelName } from "../lib/phrases.ts";
import { actOf, myDay, usually } from "../lib/today.ts";
import { LISTS, locate } from "../lib/lists.ts";
import type { Org, Task, Job } from "../lib/types.ts";

const task = (x: Partial<Task>): Task => ({ id: "1", title: "x", assignee: "sales", requester: "coordinator", status: "todo", start: "2026-12-28", due: "2026-12-28", depends_on: "", brief: "", note: "", result: "", job: "", finished: "", created: "", fixed: "no", decide: "yes", about: "", ...x });
const job = (x: Partial<Job>): Job => ({ id: "a", agent: "sales", team: ["sales"], request: "hi", start: 0, end: 1000, status: "done", files: [], steps: 1, unattended: false, seen: false, engine: "claude", attempt: 1, corrected: false, ...x });
const org = (x: Partial<Org>) => ({ tasks: [], today: "2026-12-28", goal: "", agenda: [], drafts: [], sent: [], customers: [], stages: [], ...x }) as unknown as Org;
const draft = { file: "b.md", date: "", header: {}, body: "" };
const keys = (d: ReturnType<typeof myDay>) => d.review.map((r) => [r.draft?.file, r.task?.id, r.job?.id]);

test("a finished task that left a draft is reviewed only once", () => {
  const o = org({ drafts: [draft], tasks: [task({ status: "review", job: "a" })] });
  assert.deepEqual(keys(myDay(o, [job({ files: ["drafts/b.md"] })])), [["b.md", "1", "a"]]);
  // With the draft sent, the task is left; once approved, nothing is left.
  assert.deepEqual(keys(myDay({ ...o, drafts: [] }, [job({})])), [[undefined, "1", "a"]]);
  assert.deepEqual(keys(myDay(org({ tasks: [task({ status: "done", job: "a" })] }), [job({ seen: true })])), []);
});

test("loose jobs are shown until read, and the routines of the day are not repeated", () => {
  const ts = [job({}), job({ id: "b", seen: true }), job({ id: "c", request: "/today" }), job({ id: "d", request: "/wrap-up I talked to Ana" }), job({ id: "e", status: "running" }), job({ id: "f", status: "failed" }), job({ id: "g", status: "stopped" })];
  const d = myDay(org({}), ts);
  assert.deepEqual(keys(d).map((x) => x[2]), ["a", "f"]);
  assert.deepEqual(d.runningJobs.map((t) => t.id), ["e"]);
});

test("mine: what is due, what is coming, and never what waits for someone else", () => {
  const d = myDay(org({ tasks: [task({ id: "1", assignee: "owner" }), task({ id: "2", assignee: "owner", start: "2026-12-30" }), task({ id: "3", assignee: "owner", depends_on: "1" }), task({ id: "4", assignee: "owner", start: "2027-02-01" }), task({ id: "5" }), task({ id: "6", job: "z", status: "todo" }), task({ id: "7", start: "2027-01-02" })] }), []);
  assert.deepEqual([d.now, d.soon, d.lists, d.failedOnes].map((l) => l.map((t) => t.id)), [["1"], ["2"], ["5"], ["6"]]);
  assert.equal(d.next?.id, "7");
});

test("what is up to you has one order: the list the agents read too", () => {
  const item = (x: object) => ({ kind: "customer", id: "1", title: "Send how it went", company: "Hot", date: "2026-12-29", now: true, file: "", ...x });
  const o = org({ customers: [{ id: "1", company: "Hot" }] as Org["customers"], drafts: [draft], tasks: [task({ id: "9", assignee: "owner" }), task({ id: "8", assignee: "owner", start: "2026-12-29" })], agenda: [item({ file: "b.md" }), item({ kind: "task", id: "9" }), item({ kind: "task", id: "8", now: false })] as Org["agenda"] });
  const names = (jobs: Job[]) => myDay(o, jobs).turn.map((x) => x.review?.draft?.file ?? x.task?.id ?? x.review?.job?.id);
  assert.deepEqual(names([job({ id: "loose" })]), ["b.md", "9", "loose", "8"]);
  // While an agent is fixing the text, it is not offered.
  assert.deepEqual(names([job({ status: "running", request: "fix drafts/b.md" })]), ["9", "8"]);
});

test("how long it usually takes and with which model", () => {
  assert.equal(usually([job({ end: 9000 }), job({ end: 2000 }), job({ end: 3000 }), job({ end: 99, status: "failed" })], () => true), 3000);
  assert.equal(usually([], () => true), undefined);
  assert.equal(modelName("claude-sonnet-5-6"), "Claude Sonnet 5.6");
});

test("a cited file is found where it is today, and if it does not exist it is not offered", () => {
  const existing = [...Object.keys(LISTS), "drafts/a.md", "drafts/sent/b.md", "drafts/discarded/a.md"];
  assert.deepEqual(["drafts/a.md", "drafts/b.md", "sales/customers.csv", "sales/profiles/x.md", "drafts/../a.md"].map((r) => locate(r, existing)), ["drafts/a.md", "drafts/sent/b.md", "sales/customers.csv", undefined, undefined]);
  assert.equal(field("next_step"), "Next step");
});

test("each line says what to do with it, without changing the order", () => {
  const item = (x: object) => ({ kind: "draft", id: "", title: "", company: "", date: "", now: true, file: "", ...x });
  const post = { ...draft, file: "p.md", header: { type: "post" } }, mail = { ...draft, header: { type: "email" } };
  const o = org({ drafts: [draft, post, mail].slice(1), content: [{ id: "3", hook: "Out" }] as Org["content"], tasks: [task({ id: "9", assignee: "owner" })], agenda: [item({ kind: "task", id: "9" }), item({ file: "p.md" }), item({ file: "b.md" }), item({ kind: "piece", id: "3" }), item({ kind: "piece", id: "gone" })] as Org["agenda"] });
  assert.deepEqual(myDay(o).turn.map(actOf), ["do", "publish", "send", "publish"]);
});
