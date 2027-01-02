import "server-only";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { AGENTS, splitCommand } from "../agents";
import { engine as dataOf, type EngineId } from "../engines";
import type { AgentId, Status, Step, Job, JobDetail, Past, Turn } from "../types";
import { tr } from "../i18n";
import { newPerson } from "../legacy";
import { flat, humanRequest } from "../phrases";
import { shorten, quotes, lines, stepsOf, turnsOf } from "./log";
import { customized, coordinatorExtra, modelOf, engineModel, engineOf, rulesFor } from "./settings";
import { orderFor } from "./confine";
import { expand } from "./assignment";
import { errorOf, isOurs, sessionOf, translateEvents, type RequestText } from "./events";
import { programFolders, envOf, whyUnusable, program } from "./engines";
import { AT_START, RUNS, WRITES, WRITES_SINGLE, asRule } from "./permissions";
import { projectPermissions } from "./projects";
import { Notice, saveHistory } from "./py";
import { wake } from "./clock";
import { LOG_COPY, DATA_DIR, ORG, PYTHON, LOGS, claude, claudeEnv } from "./paths";
import { measure } from "./usage";

const MOST_AT_ONCE = 4;
/** What an agent can do without asking. Everything else is denied: nobody is watching here to approve.
 * On your computer it reads only this folder and the projects you linked: it browses the internet, and a page could ask it to tell what it sees. */
const ALLOWED = [
  "WebSearch", "WebFetch", "Skill", "Agent", `Read(${asRule(ORG)}/**)`,
  ...RUNS.map((c) => `Bash(${c})`), ...WRITES.map((c) => `Edit(/${c}/**)`), ...WRITES_SINGLE.map((c) => `Edit(/${c})`),
];
/** Nobody launched by the app changes the program. In the Claude Code chat it is possible, with the person's permission (.claude/settings.json). */
const DENIED = ["mcp__*", `Read(${asRule(DATA_DIR)}/**)`, ...["app/**", "scripts/**", "videos/base/**", ".claude/**", ".githooks/**", "CLAUDE.md"].map((c) => `Edit(/${c})`), ...["Bash", "PowerShell"].flatMap((c) => [`${c}(git push *)`, `${c}(gh *)`])];

type Card = { id: string; text: string; agent?: AgentId; pid: number; start: number; end?: number; exitCode?: number | null; stopped?: boolean; hidden?: boolean; seen?: boolean; unattended?: boolean; error?: string; /** Which program it runs on. Unsaid, Claude. */ engine?: EngineId; attempt?: number; corrected?: boolean;
  /** The stopped conversation this one continues, and what was typed to continue it. */ cameFrom?: string; first?: string };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const cardPath = (id: string) => path.join(DATA_DIR, `${id}.json`);

function readCard(id: string): Card | undefined {
  try { return JSON.parse(readFileSync(cardPath(id), "utf8")); } catch { return undefined; }
}
function saveCard(f: Card) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(`${cardPath(f.id)}.tmp`, JSON.stringify(f));
  renameSync(`${cardPath(f.id)}.tmp`, cardPath(f.id));
}
const isAlive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
/** The ones launched by this same running app. Of the rest only the process number is left, and Windows reuses it: check that it is still the same program. */
const ours = new Set<string>();
const checked = new Map<string, { same: boolean; t: number }>();
const PROCESS: Record<EngineId, RegExp> = { claude: /claude/i, codex: /codex|node/i, opencode: /opencode/i, grok: /grok/i };
function stillRuns(f: Card): boolean {
  if (!isAlive(f.pid)) return false;
  if (ours.has(f.id) || process.platform !== "win32") return true;
  const seen = checked.get(f.id);
  if (seen && (!seen.same || Date.now() - seen.t < 30_000)) return seen.same;
  const who = spawnSync("tasklist", ["/FI", `PID eq ${f.pid}`, "/FO", "CSV", "/NH"], { encoding: "utf8", windowsHide: true }).stdout;
  const same = PROCESS[f.engine ?? "claude"].test(who);
  checked.set(f.id, { same, t: Date.now() });
  return same;
}

/** Only what was launched from here belongs to the company. Whoever programs may have their own Claude Code chat open in this same folder: it is neither shown nor kept. */
const isFromApp = (id: string) => Boolean(readCard(id)?.text);
/** Copies the logs that changed, and takes out the copies of other chats that earlier versions made, if Claude still has the original. */
function copyLogs() {
  try {
    if (existsSync(LOG_COPY)) for (const n of readdirSync(LOG_COPY)) {
      const id = n.replace(/\.jsonl$/, "");
      if (UUID.test(id) && !isFromApp(id) && existsSync(path.join(LOGS, `${id}.jsonl`))) rmSync(path.join(LOG_COPY, n), { recursive: true, force: true });
    }
    if (existsSync(LOGS)) cpSync(LOGS, LOG_COPY, { recursive: true, preserveTimestamps: true, filter: (from, a) => {
      const id = path.relative(LOGS, from).split(path.sep)[0].replace(/\.jsonl$/, "");
      if (id && !(UUID.test(id) && isFromApp(id))) return false;
      const s = statSync(from);
      return s.isDirectory() || (/\.jsonl?$/.test(from) && (!existsSync(a) || statSync(a).size !== s.size));
    } });
  } catch (e) { console.error("log copy:", e); }
}
/** Where a conversation's log is: Claude's or, if it already deleted it, the copy. The other programs' are written straight to the copy. */
const folderOf = (id: string) => (existsSync(path.join(LOGS, `${id}.jsonl`)) ? LOGS : LOG_COPY);

const text = (filePath: string) => { try { return readFileSync(filePath, "utf8"); } catch { return ""; } };
/** What the program answered on closing. It tells why it failed (signed out, limit used up). */
function closing(id: string, m: EngineId = "claude"): { error?: string } {
  if (m === "claude") {
    try {
      const d = JSON.parse(quotes(text(path.join(DATA_DIR, `${id}.out`))));
      return d.is_error ? { error: String(d.result ?? d.errors?.[0] ?? "").slice(0, 300) } : {};
    } catch { return {}; }
  }
  const said = errorOf(text(path.join(LOG_COPY, `${id}.jsonl`))) ?? text(path.join(DATA_DIR, `${id}.error`)).split(/\r?\n/).filter((l) => /error|fail|invalid|denied|unauthori|not logged/i.test(l)).at(-1)?.slice(0, 300), { name, signIn } = dataOf(m);
  if (said && /\b401\b|unauthori[sz]ed|not logged in|log ?in|sign in|api key|credential|authenticat/i.test(said)) return { error: tr("jobs.noAccount", { name, command: signIn, said }) };
  return said ? { error: `${name}: ${said}` } : {};
}

// ── read ──────────────────────────────────────────────────────────────

type Conversation = { turns: Turn[]; team: AgentId[]; modified: number; closed: boolean };
const memory = new Map<string, { fingerprint: string; conversation: Conversation }>();
const isAgent = (n: string): n is AgentId => AGENTS.some((a) => a.id === n);

function readText(id: string): Conversation | undefined {
  const folder = folderOf(id), main = path.join(folder, `${id}.jsonl`);
  if (!existsSync(main)) return undefined;
  const sub = path.join(folder, id, "subagents");
  const children = existsSync(sub) ? readdirSync(sub).filter((n) => n.endsWith(".jsonl")).map((n) => path.join(sub, n)) : [];
  const data = [main, ...children].map((p) => statSync(p));
  const fingerprint = data.map((d) => `${d.size}:${d.mtimeMs}`).join("|");
  const prior = memory.get(id);
  if (prior?.fingerprint === fingerprint) return prior.conversation;

  const raw = readFileSync(main, "utf8"), ls = isOurs(raw) ? translateEvents(raw) : lines(raw);
  // The folder back then: if it was later moved or renamed, that conversation's paths are still the old ones.
  const rootDir = ls.find((l) => l.cwd)?.cwd ?? ORG;
  const turns = turnsOf(ls, rootDir);
  const direct = splitCommand(turns[0]?.request ?? "").command?.agent ?? readCard(id)?.agent ?? "coordinator";
  const mine = stepsOf(ls, direct, rootDir);
  const steps: Step[] = mine.steps;
  const endings: { t: number; text: string }[] = mine.final ? [mine.final] : [];
  const team = new Set<AgentId>([direct]);
  for (const h of children) {
    let who: AgentId = direct;
    try { const n = JSON.parse(readFileSync(h.replace(/\.jsonl$/, ".meta.json"), "utf8")).agentType, id = newPerson(n); if (isAgent(id)) who = id; } catch { /* not written yet */ }
    team.add(who);
    const text = lines(readFileSync(h, "utf8"));
    const p = stepsOf(text, who, rootDir);
    steps.push(...p.steps);
    // A command that runs entirely in an agent leaves its instructions and its reply only in that agent's log.
    if (children.length === 1 && !mine.final) {
      if (p.final) endings.push(p.final);
      const u = text.find((l) => l.type === "user" && typeof l.message?.content === "string")?.message?.content;
      if (typeof u === "string" && turns[0]) turns[0].prompt ??= shorten(u.replace(/^Base directory for this skill.*\n/, "").trim(), rootDir);
    }
  }
  steps.sort((a, b) => a.t - b.t);
  turns.forEach((u, i) => {
    const until = turns[i + 1]?.t ?? Infinity;
    const inTurn = (t: number) => (i === 0 || t >= u.t) && t < until;
    u.steps = steps.filter((p) => inTurn(p.t));
    u.reply ??= endings.filter((f) => inTurn(f.t)).at(-1)?.text;
  });
  // The intermediate replies of a long conversation: the last text before the next request.
  const texts = ls.filter((l) => l.type === "assistant" && l.message?.stop_reason === "end_turn" && Array.isArray(l.message.content))
    .flatMap((l) => (l.message!.content as { type: string; text?: string }[]).filter((b) => b.type === "text" && b.text?.trim()).map((b) => ({ t: Date.parse(l.timestamp ?? "") || 0, text: shorten(b.text!.trim(), rootDir) })));
  turns.forEach((u, i) => { u.reply ??= texts.filter((x) => x.t >= u.t && x.t < (turns[i + 1]?.t ?? Infinity)).at(-1)?.text; });

  const conversation = { turns, team: [...team], modified: Math.max(...data.map((d) => d.mtimeMs)), closed: Boolean(turns.at(-1)?.reply) };
  memory.set(id, { fingerprint, conversation });
  return conversation;
}

function statusOf(f: Card, l: Conversation | undefined): Status {
  if (f.stopped) return "stopped";
  if (f.exitCode === undefined && stillRuns(f)) return "running";
  return f.exitCode === 0 || (f.exitCode === undefined && l?.closed) ? "done" : "failed";
}

/** Images and video are not written by the agent but by a script: they are looked for next to their script. */
function withImages(pathList: string[]) {
  const topics = new Set(pathList.flatMap((r) => /^videos\/[\w-]+(?=\/)/.exec(r)?.[0] ?? []));
  const images = [...topics].flatMap((t) => [t, `${t}/frames`].flatMap((d) => (existsSync(path.join(ORG, d)) ? readdirSync(path.join(ORG, d)).filter((n) => /\.(png|mp4)$/.test(n)).sort((a, b) => parseFloat(a) - parseFloat(b)).map((n) => `${d}/${n}`) : [])));
  return [...new Set([...pathList, ...images])];
}

/** A conversation's program and, if it is not Claude, what it calls it. */
function resumeInfo(id: string): { engine: EngineId; session?: string } {
  const p = path.join(folderOf(id), `${id}.jsonl`), t = p.startsWith(LOG_COPY) ? text(p) : "";
  return isOurs(t) ? { engine: "claude", ...sessionOf(t) } : { engine: "claude" };
}
/** A command stopped halfway leaves no conversation to resume: only the request in the queue. */
function resumable(id: string) {
  const { engine, session } = resumeInfo(id);
  if (engine !== "claude") return Boolean(session && program(engine));
  const p = path.join(folderOf(id), `${id}.jsonl`);
  return !p.startsWith(LOG_COPY) && existsSync(p) && lines(readFileSync(p, "utf8")).some((l) => (l.type === "user" || l.type === "assistant") && l.message);
}

function build(id: string): JobDetail | undefined {
  const f = readCard(id);
  if (!f?.text || f.hidden) return undefined;
  const current = readText(id);
  const prior = f.cameFrom ? readText(f.cameFrom) : undefined;
  const l = prior && current ? { ...current, team: [...new Set([...prior.team, ...current.team])], turns: [...prior.turns, ...current.turns.map((t, i) => (i ? t : { ...t, request: f.first! }))] } : prior ? { ...prior, closed: false } : current;
  const turns: Turn[] = l?.turns.length ? l.turns : [{ request: f.text, t: f.start, steps: [] }];
  // Just sent: the program takes a moment to log the new request of a conversation.
  if (turns.at(-1)!.request !== f.text && f.start > turns.at(-1)!.t && !f.end) turns.push({ request: f.text, t: f.start, steps: [] });
  const status = statusOf(f, l);
  const last = turns.at(-1)!;
  const steps = turns.flatMap((t) => t.steps);
  const team = l?.team ?? [f.agent ?? splitCommand(turns[0].request).command?.agent ?? "coordinator"];
  const view = last.steps.filter((p) => p.type !== "said").at(-1);
  const error = status === "failed" ? f.error || closing(id, f.engine).error || tr("jobs.cutOff") : undefined;
  return {
    id, turns, status, team, agent: team[0], request: last.request, start: last.t || turns[0].t,
    end: status === "running" ? Date.now() : f.end ?? l?.modified ?? turns[0].t,
    now: status === "running" ? (view ? view.now : tr("steps.starting")) : undefined,
    reply: last.reply, error,
    files: withImages([...new Set(steps.filter((p) => p.type === "wrote" && !p.failed && p.path).map((p) => p.path!))]),
    steps: steps.length, seen: Boolean(f.seen), unattended: Boolean(f.unattended), engine: f.engine ?? "claude", attempt: f.attempt ?? 1, corrected: Boolean(f.corrected),
  };
}

let copied = false;
function everyId() {
  if (!copied) { copied = true; copyLogs(); }
  const ids = existsSync(DATA_DIR) ? readdirSync(DATA_DIR).filter((n) => n.endsWith(".json")).map((n) => n.slice(0, -5)).filter((id) => UUID.test(id)) : [];
  return ids;
}
export function listJobs(limit = 80): Job[] {
  return everyId().flatMap((id) => {
    const d = build(id);
    if (!d) return [];
    const t: Job & { turns?: Turn[] } = { ...d };
    delete t.turns;
    return [t];
  }).sort((a, b) => b.start - a.start).slice(0, limit);
}

/** Every conversation there has been, latest first, for the side list. It is searched in all that was asked and answered, not only in the last thing. */
export function past(q = ""): Past[] {
  const query = flat(q.trim());
  return everyId().flatMap((id) => {
    const d = build(id);
    if (!d || (query && !d.turns.some((t) => flat(`${humanRequest(t.request)} ${t.reply ?? ""}`).includes(query)))) return [];
    return [{ id, title: humanRequest(d.turns[0].request), agent: d.agent, team: d.team, start: d.start, status: d.status, unattended: d.unattended, seen: d.seen }];
  }).sort((a, b) => b.start - a.start);
}

/** Who worked in a conversation launched by this app. */
export function ownerOf(id: string): AgentId | undefined { const f = readCard(id); return f && (f.agent ?? splitCommand(f.first ?? f.text).command?.agent ?? "coordinator"); }

export const detail = (id: string) => (UUID.test(id) ? build(id) : undefined);

// ── launch and stop ───────────────────────────────────────────────────

/** What it takes to open one of the programs other than Claude. Leaves the request written in its log. */
function prepare(m: RequestText["engine"], id: string, from: AgentId, stdinText: string, request: string, resumeId: string | undefined, linked: ReturnType<typeof projectPermissions>) {
  const p = program(m)!, command = splitCommand(stdinText).command, env = envOf(m);
  env.ORG_ACTOR = from;
  const query = (args: string[]) => spawnSync(PYTHON, ["scripts/org.py", ...args], { cwd: ORG, env, encoding: "utf8", windowsHide: true, timeout: 30_000 }).stdout ?? "";
  const expanded = command ? expand(readFileSync(path.join(ORG, ".claude", "skills", command.id, "SKILL.md"), "utf8"), splitCommand(stdinText).rest, query) : stdinText;
  let tree: string | undefined = ORG;
  while (tree && !existsSync(path.join(tree, ".git"))) tree = path.dirname(tree) === tree ? undefined : path.dirname(tree);
  const file = path.join(DATA_DIR, `${id}.request`);
  const o = orderFor(m, { org: ORG, tree, projects: linked.folders, programs: m === "codex" ? programFolders() : [], windows: process.platform === "win32", model: engineModel(m), start: command?.id === "start", resumeId, id, rules: rulesFor(from, linked.folders), request: expanded, file });
  const args = [...p.before, ...o.args];
  if (process.platform === "win32" && args.join(" ").length > 31_000) throw new Notice(tr("jobs.pathTooLong", { name: dataOf(m).name }));
  mkdirSync(LOG_COPY, { recursive: true });
  if (o.save) writeFileSync(file, o.save);
  closeSync(openSync(path.join(ORG, "data.db-journal"), "a")); // Confined, an agent can write to this database file, but not create it.
  const line: RequestText = { type: "request", engine: m, content: request, prompt: command ? expanded : undefined, cwd: ORG, timestamp: new Date().toISOString() };
  appendFileSync(path.join(LOG_COPY, `${id}.jsonl`), `${JSON.stringify(line)}\n`);
  return { bin: p.bin, args, env: { ...env, ...o.env }, stdinText: o.stdinText, output: path.join(LOG_COPY, `${id}.jsonl`) };
}

export async function launchJob(text: string, who?: AgentId, resumeId?: string, unattendedRun = false, more: Pick<Card, "attempt" | "corrected"> = {}): Promise<string> {
  const request = text.trim();
  if (!request) throw new Notice(tr("errors.sayWhat"));
  if (request.length > 20_000) throw new Notice(tr("errors.tooLong"));
  if (resumeId && !UUID.test(resumeId)) throw new Notice(tr("errors.noConversation"));
  // A conversation stays with the program it started on, even if another is chosen later.
  const from = who ?? (resumeId ? detail(resumeId)?.agent : undefined) ?? splitCommand(request).command?.agent ?? "coordinator", continues = Boolean(resumeId && resumable(resumeId));
  const engine = resumeId && continues ? resumeInfo(resumeId).engine : engineOf(from);
  if (engine !== "claude") { const bad = await whyUnusable(engine); if (bad) throw new Notice(bad); }

  const active = listJobs().filter((t) => t.status === "running");
  if (active.length >= MOST_AT_ONCE) throw new Notice(tr("jobs.tooMany", { n: MOST_AT_ONCE }));
  const previous = resumeId ? detail(resumeId) : undefined;
  if (resumeId && !previous) throw new Notice(tr("errors.noConversation"));
  if (previous?.status === "running") throw new Notice(tr("jobs.stillWorking"));

  const cutShort = resumeId && !continues ? previous : undefined;
  const id = resumeId && !cutShort ? resumeId : randomUUID();
  const stdinText = cutShort ? `Before, you were asked for this:\n${cutShort.turns.map((t) => t.request).join("\n")}\n\n${cutShort.reply ? `You answered: ${cutShort.reply.slice(0, 3000)}\n\n` : "You were stopped halfway. "}What you left written: ${cutShort.files.join(", ") || "nothing"}. Look at it and go on from there.\n\nNow you are told:\n${request}` : request;
  const agent = who ?? previous?.agent;
  const linked = projectPermissions();
  mkdirSync(DATA_DIR, { recursive: true });
  const order = engine === "claude" ? withClaude(id, stdinText, request, agent, Boolean(resumeId && !cutShort), linked) : prepare(engine, id, from, stdinText, request, resumeId && !cutShort ? resumeInfo(resumeId).session : undefined, linked);

  saveHistory(`Before: ${request}`, 0); // If the agent breaks something, this is how it all was.
  const output = openSync(order.output, engine === "claude" ? "w" : "a"), error = openSync(path.join(DATA_DIR, `${id}.error`), "w");
  const child = spawn(order.bin, order.args, { cwd: ORG, env: order.env, detached: true, windowsHide: true, stdio: ["pipe", output, error] });
  closeSync(output); closeSync(error);
  const close = (exitCode: number | null, notice?: string) => {
    const f = readCard(id), bad = exitCode === 0 && engine !== "claude" && errorOf(readFileSync(order.output, "utf8")); // Grok exits cleanly even when it was cut short.
    if (f && f.pid === (child.pid ?? -1)) saveCard({ ...f, exitCode: bad ? 1 : exitCode, end: Date.now(), error: notice });
    copyLogs(); saveHistory(`After: ${request}`, 1); wake();
    if (engine === "claude") void measure(ownerOf);
  };
  ours.add(id);
  const card = readCard(id);
  saveCard({ id, text: request, agent, engine, cameFrom: cutShort ? resumeId : card?.cameFrom, first: cutShort ? request : card?.first, pid: child.pid ?? -1, start: Date.now(), unattended: unattendedRun, ...more });
  child.on("error", () => close(1, engine === "claude" ? tr("jobs.noClaude") : tr("jobs.couldNotOpen", { name: dataOf(engine).name })));
  child.on("exit", (c) => close(c));
  child.stdin?.on("error", () => {});
  child.stdin?.end(order.stdinText);
  if (cutShort) hide(resumeId!, true);
  child.unref();
  return id;
}

/** Claude reads only this folder's rules, agents and commands. */
function withClaude(id: string, stdinText: string, request: string, agent: AgentId | undefined, resuming: boolean, linked: ReturnType<typeof projectPermissions>) {
  const team = customized(linked.folders), ofCoordinator = coordinatorExtra(linked.folders);
  if (team) writeFileSync(path.join(DATA_DIR, `${id}.team`), team);
  const args = ["-p", ...(resuming ? ["--resume", id] : ["--session-id", id]), "--output-format", "json",
    // --model would beat the one on an agent's card, so it only goes in when Coordination is talking. What the company changed about the rest goes in --agents.
    ...(agent && agent !== "coordinator" && !stdinText.startsWith("/") ? ["--agent", agent] : ["--model", modelOf("coordinator"), ...(ofCoordinator ? ["--append-system-prompt", ofCoordinator] : [])]),
    ...(team ? ["--agents", path.join(DATA_DIR, `${id}.team`)] : []), "--settings", linked.settings,
    "--thinking-display", "summarized",
    "--disallowedTools", ...DENIED, ...linked.deny, "--allowedTools", ...ALLOWED, ...linked.allow, ...(splitCommand(stdinText).command?.id === "start" ? AT_START.map((r) => `Edit(/${r})`) : [])];
  const env = claudeEnv();
  env.ORG_ACTOR = agent ?? splitCommand(request).command?.agent ?? "coordinator"; // With this the database records who wrote each thing.
  env.CLAUDE_CODE_DISABLE_AUTO_MEMORY = "1"; // That memory belongs to whoever is programming; the company's is in data.db.
  return { bin: claude(), args, env, stdinText, output: path.join(DATA_DIR, `${id}.out`) };
}

export function stop(id: string) {
  const f = UUID.test(id) ? readCard(id) : undefined;
  if (!f || f.exitCode !== undefined || !stillRuns(f)) throw new Notice(tr("jobs.alreadyDone"));
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(f.pid), "/T", "/F"], { windowsHide: true });
  else process.kill(-f.pid, "SIGTERM");
  saveCard({ ...f, stopped: true, exitCode: null, end: Date.now() });
}

const mark = (id: string, patch: Partial<Card>) => {
  if (!UUID.test(id)) throw new Notice(tr("errors.noJob"));
  saveCard({ ...(readCard(id) ?? { id, text: "", pid: -1, start: 0, exitCode: 0 }), ...patch });
};
export const hide = (id: string, hidden: boolean) => mark(id, { hidden });
/** The person already read the reply. */
export const markSeen = (id: string) => { if (readCard(id)) mark(id, { seen: true }); };
