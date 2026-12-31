import "server-only";
import { execFile } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { AGENTS, command } from "../agents";
import { newCommand, newPerson } from "../legacy";
import type { AgentId } from "../types";
import { LASTS, upToDate, costOf, usageOf, type Spending, type Usage } from "../usage";
import { DATA_DIR, LOGS, claude, claudeEnv } from "./paths";

const MEASURED = path.join(DATA_DIR, "usage.json");
type Owner = (id: string) => AgentId | undefined;
const PROJECTS = path.dirname(LOGS);
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The last thing Claude saved on this computer about the plan. */
function saved() {
  try { return JSON.parse(readFileSync(path.join(homedir(), ".claude.json"), "utf8")).cachedUsageUtilization; } catch { return undefined; }
}

let spends = false;
/** Asks Claude to look at the plan. It is the /usage command: it neither chats nor spends. If it ever spent, it is not asked again. */
const inspect = () => new Promise<void>((ok) => {
  const h = execFile(claude(), ["-p", "/usage", "--model", "haiku", "--output-format", "json", "--no-session-persistence"], { cwd: DATA_DIR, env: claudeEnv(), encoding: "utf8", windowsHide: true, timeout: 30_000 }, (e, output) => {
    try { spends = JSON.parse(output).total_cost_usd > 0; if (spends) console.error("usage: /usage is no longer free, it will not be asked again"); } catch { if (e) console.error("usage:", e.message); }
    ok();
  });
  h.stdin?.on("error", () => {});
  h.stdin?.end();
});

type FileView = { readUpTo: number; expenses: Map<string, Spending> };
const files = new Map<string, FileView>();

const ofCommand = (skill = "") => command(newCommand(`/${skill}`).slice(1));

/** Whose reply it is, going by which log it is in. */
function whoIs(filePath: string, ownerOf: Owner): (skill?: string) => AgentId | undefined {
  const [folder, session, ...sub] = path.relative(PROJECTS, filePath).split(path.sep);
  if (!same(folder, path.basename(LOGS))) return () => undefined;
  const owner = ownerOf(session.replace(/\.jsonl$/, ""));
  if (!sub.length) return (skill) => owner ?? ofCommand(skill)?.agent ?? "coordinator";
  let type: AgentId | undefined;
  try { const n = JSON.parse(readFileSync(filePath.replace(/\.jsonl$/, ".meta.json"), "utf8")).agentType; type = AGENTS.find((a) => a.id === newPerson(n))?.id; } catch { /* not written yet */ }
  return (skill) => type ?? ofCommand(skill)?.agent ?? owner ?? "coordinator";
}

/** Reads what is new in a log. They weigh hundreds of megabytes: they are read in chunks and only from where it left off. */
async function readText(filePath: string, weighs: number, ownerOf: Owner) {
  let a = files.get(filePath);
  if (!a || weighs < a.readUpTo) files.set(filePath, (a = { readUpTo: 0, expenses: new Map() }));
  if (weighs === a.readUpTo) return;
  const who = whoIs(filePath, ownerOf);
  let rest: Buffer = Buffer.alloc(0);
  for await (const part of createReadStream(filePath, { start: a.readUpTo, end: weighs - 1, highWaterMark: 4 << 20 })) {
    const b: Buffer = rest.length ? Buffer.concat([rest, part]) : part;
    let i = 0;
    for (let j; (j = b.indexOf(10, i)) >= 0; i = j + 1) {
      const l = b.subarray(i, j);
      if (!l.includes('"usage"')) continue;
      try {
        const d = JSON.parse(l.toString("utf8")), m = d.type === "assistant" && d.message;
        // A reply takes several lines and they all repeat the same cost.
        if (m?.usage && m.id && !a.expenses.has(m.id)) a.expenses.set(m.id, { t: Date.parse(d.timestamp), cost: costOf(m.model ?? "", m.usage), who: who(d.attributionSkill) });
      } catch { /* a damaged line does not stop the count */ }
    }
    a.readUpTo += i;
    rest = b.subarray(i);
  }
}

/** What each Claude reply cost on this computer since `since`: the agents' and yours in VS Code. */
async function expenses(since: number, ownerOf: Owner): Promise<Spending[]> {
  const seen = new Set<string>();
  for (const r of existsSync(PROJECTS) ? readdirSync(PROJECTS, { recursive: true, encoding: "utf8" }) : []) {
    if (!r.endsWith(".jsonl")) continue;
    const filePath = path.join(PROJECTS, r);
    try { const s = statSync(filePath); if (s.mtimeMs < since) continue; seen.add(filePath); await readText(filePath, s.size, ownerOf); } catch { /* it was deleted while being read */ }
  }
  for (const [filePath, a] of files) {
    if (!seen.has(filePath)) { files.delete(filePath); continue; }
    for (const [id, g] of a.expenses) if (g.t < since) a.expenses.delete(id);
  }
  return [...files.values()].flatMap((a) => [...a.expenses.values()]);
}

let measuring: Promise<void> = Promise.resolve();
/** Measures what the agents have used and saves it. Called when one finishes; nobody else asks about the plan. */
export function measure(ownerOf: Owner): Promise<void> {
  measuring = measuring.then(async () => {
    mkdirSync(DATA_DIR, { recursive: true });
    if (!spends) await inspect();
    const plan = saved();
    if (Date.now() - (plan?.fetchedAtMs ?? 0) > 5 * 60_000) return; // Claude did not answer: with an old total the figures would be wrong.
    const u = usageOf(plan, await expenses(Date.now() - LASTS.week, ownerOf));
    if (u) writeFileSync(MEASURED, JSON.stringify(u));
  }).catch((e) => console.error("usage:", e));
  return measuring;
}

/** The last measurement. If an agent just finished, it waits for its figures. */
export async function usage(): Promise<Usage | null> {
  await measuring;
  try { return upToDate(JSON.parse(readFileSync(MEASURED, "utf8"))); } catch { return null; }
}
