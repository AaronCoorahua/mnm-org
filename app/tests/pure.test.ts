import assert from "node:assert/strict";
import { test } from "node:test";
import { splitCommand } from "../lib/agents.ts";
import { isAllowed } from "../lib/gate.ts";
import { shorten, cleanRequest, lines, stepsOf, turnsOf } from "../lib/server/log.ts";

const ORG = "C:\\Users\\X\\Projects\\mnm-org";
const l = (o: object) => JSON.stringify(o);

test("it only answers the app itself", () => {
  assert.ok(isAllowed("GET", "127.0.0.1:4100", null, null));
  assert.ok(isAllowed("POST", "localhost:4100", "http://localhost:4100", "same-origin"));
  assert.ok(!isAllowed("GET", "bad.com:4100", null, null));
  assert.ok(!isAllowed("GET", null, null, null));
  assert.ok(!isAllowed("POST", "localhost:4100", "https://bad.com", "cross-site"));
  assert.ok(!isAllowed("POST", "localhost:4100", null, null));
  assert.ok(!isAllowed("POST", "localhost:4100", "http://localhost:3000", "same-site"));
});

test("splits the command from what was typed", () => {
  assert.deepEqual([splitCommand("/email Ana\nhi").command?.id, splitCommand("/email Ana\nhi").rest], ["email", "Ana\nhi"]);
  assert.equal(splitCommand("/today").command?.agent, "coordinator");
  assert.equal(splitCommand("/nothing x").command, undefined);
  assert.equal(splitCommand(" hi ").rest, "hi");
});

test("shortens Windows paths, whatever the slashes and capitals", () => {
  assert.equal(shorten("See C:\\Users\\X\\Projects\\mnm-org\\sales\\a.csv and c:/users/x/projects/docs/A.md", ORG), "See sales/a.csv and docs/A.md");
});

test("removes the tags Claude adds", () => {
  assert.equal(cleanRequest("<command-message>x</command-message><command-name>/today</command-name><command-args></command-args>"), "/today");
  assert.equal(cleanRequest("<system-reminder>no</system-reminder>hi"), "hi");
  assert.equal(cleanRequest("<local-command-stdout>x</local-command-stdout>"), "");
});

test("the summary Claude writes to itself in a long conversation is not a request", () => {
  const summary = "This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion.";
  const ls = lines([
    l({ type: "user", timestamp: "2026-12-27T10:00:00Z", message: { role: "user", content: "hi" } }),
    l({ type: "assistant", uuid: "a", timestamp: "2026-12-27T10:00:01Z", message: { role: "assistant", stop_reason: "end_turn", content: [{ type: "text", text: "Hello" }] } }),
    l({ type: "user", isCompactSummary: true, timestamp: "2026-12-27T10:00:02Z", message: { role: "user", content: "Any other wording" } }),
    l({ type: "user", timestamp: "2026-12-27T10:00:03Z", message: { role: "user", content: [{ type: "text", text: summary }] } }),
    l({ type: "user", timestamp: "2026-12-27T10:00:04Z", message: { role: "user", content: "go on" } }),
  ].join("\n"));
  assert.deepEqual(turnsOf(ls, ORG).map((t) => t.request), ["hi", "go on"]);
});

test("from a log to turns and steps, without repeating the request and putting up with a half-written line", () => {
  const ls = lines([
    l({ type: "queue-operation", operation: "enqueue", content: "hi", timestamp: "2026-12-27T10:00:00Z" }),
    l({ type: "user", timestamp: "2026-12-27T10:00:01Z", message: { role: "user", content: "hi" } }),
    '{"type":"api-request","x":1}',
    l({ type: "assistant", uuid: "a", timestamp: "2026-12-27T10:00:02Z", message: { role: "assistant", stop_reason: "tool_use", content: [{ type: "thinking", thinking: "" }, { type: "thinking", thinking: "mm" }, { type: "tool_use", id: "t1", name: "Read", input: { file_path: "C:\\Users\\X\\Projects\\mnm-org\\company\\goals.md" } }] } }),
    l({ type: "user", timestamp: "2026-12-27T10:00:03Z", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", is_error: true }] } }),
    l({ type: "assistant", uuid: "b", timestamp: "2026-12-27T10:00:04Z", message: { role: "assistant", stop_reason: "end_turn", content: [{ type: "text", text: "Done" }] } }),
    '{"type":"assis',
  ].join("\n"));
  assert.deepEqual(turnsOf(ls, ORG).map((t) => t.request), ["hi"]);
  const { steps, final } = stepsOf(ls, "coordinator", ORG);
  assert.deepEqual(steps.map((p) => [p.type, p.text, p.path, p.failed]), [["thought", "Thought", undefined, undefined], ["read", "Read “Goals”", "company/goals.md", true]]);
  assert.equal(final?.text, "Done");
  assert.equal(steps[1].now, "Reading “Goals”");
});
