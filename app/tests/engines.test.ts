import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { validModel } from "../lib/engines.ts";
import { configOpenCode, outsideOf, orderFor, otherCommands, codexProfile, type Confinement } from "../lib/server/confine.ts";
import { expand, splitFrontMatter } from "../lib/server/assignment.ts";
import { errorOf, isOurs, sessionOf, withoutShell, translateEvents } from "../lib/server/events.ts";
import { stepsOf, turnsOf } from "../lib/server/log.ts";

const home = path.resolve("/home/ana"), ORG = path.join(home, "mnm-org");
const e: Confinement = { org: ORG, tree: ORG, projects: [path.join(home, "my-app")], programs: [], windows: false, start: false, id: "x", rules: "R", request: "P", file: "a" };

/** How Grok compares them: * does not go past a folder and ** does. */
const glob = (p: string) => new RegExp(`^${p.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\\\^/g, "^").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]").replace(/\u0000/g, ".*").replace(/\[!/g, "[^/")}$`);
const denies = (rules: string[], filePath: string) => rules.some((r) => glob(r).test(filePath));

test("Grok reads these folders and nothing else on the computer", () => {
  for (const [windows, rootDir] of [[true, "C:/Users/Ana Maria"], [false, "/home/ana"]] as const) {
    const rules = outsideOf([`${rootDir}/things/mnm-org`, `${rootDir}/things/my-app`, `${rootDir}/other`], windows);
    for (const yes of ["things/mnm-org/sales/a.md", "things/mnm-org", "things/my-app/src/x.ts", "other/README.md"]) assert.ok(!denies(rules, `${rootDir}/${yes}`), yes);
    for (const no of [".ssh/id_rsa", ".gitconfig", "things", "", "things/mnm-org-old/a", "things/mnm/a", "things/m", "things/my-ap", "things/my-app2/x", "things/neighbor/a.txt", "others/x", "oth", "Documents/x/y/z.md"]) assert.ok(denies(rules, `${rootDir}/${no}`.replace(/\/$/, "")), no);
    assert.ok(denies(rules, windows ? "D:/x/y" : "/etc/passwd") && denies(rules, windows ? "C:/Windows/x" : "/home/ben/x"));
  }
});

test("from the console, only the commands of the company", () => {
  const rules = otherCommands(["python scripts/org.py list *", "python scripts/org.py status", "node scripts/video.mjs *"]).map((r) => new RegExp(`^${r.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\[!/g, "[^")}$`, "s"));
  const no = (c: string) => rules.some((r) => r.test(c));
  for (const c of ["python scripts/org.py list tasks", "python scripts/org.py status", "node scripts/video.mjs final x"]) assert.ok(!no(c), c);
  for (const c of ["cat .env", "git log", "python -c x", "python scripts/org.py sent a.md", "python scripts/other.py", "node -e 1", "python scripts/org.py lister", "Get-Content x"]) assert.ok(no(c), c);
});

test("OpenCode writes only in its own place, and what is denied goes after what is allowed", () => {
  const p = configOpenCode(e).permission, order = Object.keys(p.edit);
  assert.equal(p["*"], "deny");
  assert.ok(order[0] === "*" && p.edit["sales/*"] === "allow" && p.edit["company/business.md"] === "allow" && !("company/goals.md" in p.edit) && order.at(-1) === "videos/base/*");
  assert.ok(p.read["../my-app/*"] === "allow" && p.read["*/.env"] === "deny" && p.read[".env"] === "deny" && p.grep === "deny");
  assert.equal(configOpenCode({ ...e, start: true }).permission.edit["company/goals.md"], "allow");
  const above = configOpenCode({ ...e, tree: home }).permission; // MNM Org inside another repository: paths are counted from there.
  assert.ok(above.edit["mnm-org/sales/*"] === "allow" && !("sales/*" in above.edit) && !("*" in above.read && above.read["*"] === "allow"));
});

test("Codex runs confined, without your settings, and continues the same conversation", () => {
  const profile = codexProfile({ ...e, windows: true }).join(" ");
  assert.match(profile, /"\."="read"/); assert.match(profile, /"sales"="write"/); assert.match(profile, /"\.env"="deny"/); assert.match(profile, /sandbox="mxc"/);
  assert.doesNotMatch(profile, /"company\/goals\.md"="write"/);
  const { args, stdinText } = orderFor("codex", { ...e, resumeId: "s1", model: "gpt-x" });
  assert.deepEqual(args.slice(0, 2), ["exec", "resume"]);
  assert.ok(args.includes("--ignore-user-config") && args.at(-1) === "-" && args.at(-2) === "s1" && args[args.indexOf("-m") + 1] === "gpt-x" && stdinText === "P");
  assert.match(orderFor("codex", e).stdinText, /<rules>\nR\n<\/rules>\n\nP/);
});

test("a model is a name and not another option of the program", () => {
  assert.ok(["gpt-6.2-sol", "openrouter/qwen/qwen3-coder", "ollama/llama3.3:70b"].every(validModel));
  assert.ok(!["--yolo", "a b", "", "x;y", "$(x)"].some(validModel));
});

test("a command is put together the way Claude would", () => {
  const skill = "---\nname: x\nagent: sales\n---\nHi\n!`python scripts/org.py list tasks`\n!`rm -rf x`\nAsks: $ARGUMENTS";
  assert.equal(expand(skill, "something $1", (a) => `<${a.join("+")}>\n`), "Hi\n<list+tasks>\n!`rm -rf x`\nAsks: something $1");
  assert.equal(expand("---\na: b\n---\nHi", "more", () => ""), "Hi\n\nmore");
  assert.equal(splitFrontMatter("---\r\nmodel: m: 1\r\n---\r\nX").data.model, "m: 1");
});

const request = (engine: string, content = "Hi", timestamp = "2027-01-05T10:00:00.000Z") => JSON.stringify({ type: "request", engine, content, cwd: ORG, timestamp });
const log = (...ls: (object | string)[]) => ls.map((l) => (typeof l === "string" ? l : JSON.stringify(l))).join("\n");
const view = (t: string) => { const ls = translateEvents(t), { steps, final } = stepsOf(ls, "sales", ORG); return { turns: turnsOf(ls, ORG), final: final?.text, steps: steps.map((p) => [p.type, p.text, p.path, p.failed].filter(Boolean)) }; };

test("from Codex to the steps the app shows", () => {
  const cmd = (id: string, command: string, exit_code: number | null, type = "item.completed") => ({ type, item: { id, type: "command_execution", command, exit_code, status: exit_code ? "failed" : "completed" } });
  const t = log(request("codex"), { type: "thread.started", thread_id: "t-1" }, { type: "item.completed", item: { id: "i0", type: "error", message: "notice", severity: "warning" } },
    { type: "item.completed", item: { id: "i1", type: "agent_message", text: "Looking at the data." } }, cmd("i2", "bash -lc 'cat company/goals.md'", null, "item.started"), cmd("i2", "bash -lc 'cat company/goals.md'", 0),
    cmd("i3", `"C:\\\\pwsh.exe" -Command "python scripts/org.py list customers"`, 1), { type: "item.completed", item: { id: "i4", type: "file_change", status: "completed", changes: [{ path: path.join(ORG, "sales", "a.md"), kind: "add" }] } },
    { type: "item.completed", item: { id: "i5", type: "web_search", query: "hotels in Lima" } }, { type: "item.completed", item: { id: "i6", type: "agent_message", text: "Done." } });
  assert.deepEqual(view(t).final, undefined, "until the turn closes, that is not the reply");
  const v = view(log(t, { type: "turn.completed" }));
  assert.equal(v.final, "Done.");
  assert.deepEqual(v.steps, [["said", "Looking at the data."], ["read", "Read “Goals”", "company/goals.md"], ["checked", "Looked at the customers", true], ["wrote", "Wrote a.md", "sales/a.md"].map((x) => (x === "Wrote a.md" ? "Wrote “A”" : x)), ["web", "Searched “hotels in Lima”"]]);
  assert.deepEqual(sessionOf(t), { engine: "codex", session: "t-1" });
});

test("from OpenCode and Grok to the same steps, and two requests in a row do not mix", () => {
  const p = (type: string, part: object, timestamp: number) => ({ type, timestamp, sessionID: "ses_1", part }), T = Date.parse("2027-01-05T10:00:00Z");
  const oc = log(request("opencode"), p("tool_use", { tool: "read", callID: "c1", state: { status: "completed", input: { filePath: path.join(ORG, "company", "voice.md") } } }, T + 5), p("tool_use", { tool: "todowrite", callID: "c2", state: { status: "completed", input: {} } }, T + 6), p("text", { text: "One." }, T + 9), p("step_finish", { reason: "stop" }, T + 9),
    request("opencode", "Another", "2027-01-05T11:00:00.000Z"), p("tool_use", { tool: "bash", callID: "c1", state: { status: "error", input: { command: "cat .env" } } }, T + 3_600_005), p("text", { text: "Two." }, T + 3_600_009), p("step_finish", { reason: "stop" }, T + 3_600_010));
  assert.deepEqual([view(oc).turns.map((t) => t.request), view(oc).final, view(oc).steps], [["Hi", "Another"], "Two.", [["read", "Read “How we talk”", "company/voice.md"], ["read", "Read .env", ".env", true]]]);
  const gk = log(request("grok"), { type: "system", session_id: "g-1" }, { type: "assistant", message: { content: [{ type: "text", text: "On it." }, { type: "tool_use", id: "c1", name: "write", input: { file_path: path.join(ORG, "sales", "b.md") } }] } }, { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "c1", is_error: true }] } });
  assert.deepEqual(view(gk).steps, [["said", "On it."], ["wrote", "Wrote “B”", "sales/b.md", true]]);
  assert.equal(errorOf(log(gk, { type: "result", is_error: true, errors: ["cancelled"] })), "It tried something it is not allowed to do and stopped.");
  assert.equal(errorOf(log(request("codex"), { type: "turn.failed", error: { message: "usage limit" } })), "usage limit");
  assert.equal(errorOf(log(request("opencode"), { type: "error", error: { name: "X", data: { message: "no quota" } } }, request("opencode"))), undefined, "the error belonged to the previous request");
  assert.ok(isOurs(oc) && !isOurs('{"type":"user"}') && translateEvents(`${oc}\n{"type":"te`).length === translateEvents(oc).length);
});

test("takes the command out of the shell that wraps it", () => {
  assert.deepEqual(["bash -lc 'echo it'\\''s'", '"C:\\x\\pwsh.exe" -Command "a \\"b\\""', "python -c 'x'", "ls"].map(withoutShell), ["echo it's", 'a "b"', "python -c 'x'", "ls"]);
});
