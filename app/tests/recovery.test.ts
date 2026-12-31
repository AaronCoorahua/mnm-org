import assert from "node:assert/strict";
import { test } from "node:test";
import { whatChanged } from "../lib/changes.ts";
import { ROUTINES } from "../lib/routines.ts";
import { onHold, toCorrect, toRetry } from "../lib/recovery.ts";
import type { Org, Task, Job } from "../lib/types.ts";

const MIN = 60_000, now = new Date(2027, 0, 5, 12).getTime();
const job = (x: Partial<Job>) => ({ id: "a", agent: "sales", team: ["sales"], request: "/follow-up", start: now - 40 * MIN, end: now - 30 * MIN, status: "failed", files: [], steps: 1, fromApp: true, unattended: true, seen: false, engine: "claude", attempt: 1, corrected: false, ...x }) as Job;
const task = (x: Partial<Task>) => ({ id: "1", assignee: "sales", status: "doing", job: "a", ...x }) as Task;
const quota = "You've hit your limit · resets 3pm";

test("what failed on its own is tried again, just once and after a while", () => {
  const returnsAt = (t: Partial<Job>, ts: Task[] = []) => toRetry({ tasks: ts }, [job(t)], now).length;
  assert.equal(returnsAt({}), 1);
  assert.equal(returnsAt({ request: "Write to Ana" }), 0, "without a task or a command there is no telling what it was");
  assert.equal(returnsAt({ request: "Write to Ana" }, [task({})]), 1);
  assert.equal(returnsAt({}, [task({ status: "done" })]), 0, "it was already marked as done");
  for (const no of [{ attempt: 2 }, { unattended: false }, { seen: true }, { status: "stopped" as const }, { end: now - 5 * MIN }, { end: now - 1500 * MIN }]) assert.equal(returnsAt(no), 0, JSON.stringify(no));
});

test("with the limit used up nobody starts on their own for an hour, and then it is tried again", () => {
  assert.deepEqual(onHold([job({ error: quota })], now), { until: now + 30 * MIN, why: "Claude Code has used up its limit." });
  assert.equal(onHold([job({ error: quota, end: now - 61 * MIN })], now), undefined);
  assert.equal(onHold([job({ error: "It was cut off before finishing." })], now), undefined);
  assert.equal(onHold([job({ error: quota }), job({ id: "b", status: "done", end: now - MIN })], now), undefined, "the last one went well");
  assert.equal(onHold([job({ error: quota, unattended: false })], now), undefined, "what you asked for yourself holds nobody back");
  assert.equal(toRetry({ tasks: [] }, [job({ error: quota })], now).length, 0);
  assert.equal(toRetry({ tasks: [] }, [job({ error: quota, attempt: 3, end: now - 61 * MIN })], now).length, 1);
});

test("a draft that does not pass the check is corrected once, if you did not touch it and it is not up to you", () => {
  const stiff = { id: "stiff", text: "Sounds like a formal letter" }, signature = { id: "signature", text: "Your signature is missing" };
  const b = (x: object = {}) => ({ file: "x.md", date: new Date(now - 31 * MIN).toISOString(), header: {}, body: "", warnings: [stiff], ...x });
  const goes = (bo: object, t: Partial<Job> = {}) => toCorrect({ drafts: [b(bo)] } as Pick<Org, "drafts">, [job({ status: "done", files: ["drafts/x.md"], ...t })], now).map((x) => x.warnings);
  assert.deepEqual(goes({}), [[stiff.text]]);
  assert.deepEqual(goes({ warnings: [signature, stiff] }), [[stiff.text]]);
  assert.deepEqual([goes({ warnings: [] }), goes({ warnings: [signature] }), goes({ date: new Date(now).toISOString() }), goes({}, { corrected: true }), goes({}, { unattended: false }), goes({}, { files: [] })], [[], [], [], [], [], []]);
});

test("says what you changed, only what is different", () => {
  assert.equal(whatChanged("Dear Ana:\nI saw your website. Regards.", "Hi Ana,\nI saw your website. Regards."), "Removed: “Dear Ana:” Added: “Hi Ana,”");
  assert.equal(whatChanged("One. Two. Three.", "One. Three."), "Removed: “Two.”");
  assert.equal(whatChanged("One.\nTwo.", "One.\nTwo.\nBye."), "Added: “Bye.”");
  assert.equal(whatChanged("Hi.\n\nBye.", "Hi.\r\nBye. "), undefined);
});

test("learns when there is something to learn from", () => {
  const notNeeded = (toLearn: string[]) => ROUTINES.find((r) => r.id === "learn")!.notNeeded!({ toLearn: toLearn, today: "2027-01-05" } as Org, 0);
  assert.ok(notNeeded([]) && notNeeded(["2027-01-04"]) && notNeeded(["2027-01-05", "2027-01-05"]));
  assert.ok(!notNeeded(["2027-01-05", "2027-01-05", "2027-01-04"]) && !notNeeded(["2027-01-02"]));
});
