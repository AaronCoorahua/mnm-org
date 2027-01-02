/**
 * From Claude's logs (one JSON line per event) to something readable: who did what, in sentences.
 * Pure: takes text and returns data. What is not recognized is ignored; Claude decides the format and it may change.
 */
import { hasText, tr, type Key } from "../i18n.ts";
import { newCall, newCommand, newPaths, newPerson } from "../legacy.ts";
import { fileName } from "../phrases.ts";
import type { AgentId, Step, Turn } from "../types";

export type Block = { type: string; id?: string; tool_use_id?: string; name?: string; input?: Record<string, unknown>; text?: string; thinking?: string; content?: unknown; is_error?: boolean };
export type Line = { type: string; subtype?: string; /** The folder Claude was opened in. */ cwd?: string; operation?: string; content?: string; timestamp?: string; uuid?: string; isMeta?: boolean; /** What Claude writes to itself when a conversation gets too long. */ isCompactSummary?: boolean; isSidechain?: boolean; message?: { role: string; stop_reason?: string | null; content: string | Block[] } };

const NOISE = /<(ide_\w+|system-reminder|local-command-caveat|command-message|task-notification)\b[^>]*>[\s\S]*?<\/\1>/g;

export function lines(text: string): Line[] {
  const output: Line[] = [];
  for (const l of text.split("\n")) {
    // The copies of each model call are heavy and repeat the same thing.
    if (!l || l.startsWith('{"type":"api-')) continue;
    try { output.push(JSON.parse(quotes(l))); } catch { /* the last line may be half written */ }
  }
  return output;
}

/** What the person typed, without the tags Claude adds. Empty if they did not write it. */
export function cleanRequest(t: string): string {
  const name = /<command-name>(\/?[\w:-]+)<\/command-name>/.exec(t);
  if (name) return newCommand(`${name[1].startsWith("/") ? "" : "/"}${name[1]} ${/<command-args>([\s\S]*?)<\/command-args>/.exec(t)?.[1] ?? ""}`.trim());
  const cleaned = t.replace(NOISE, "").trim();
  if (cleaned.startsWith("This session is being continued from a previous conversation")) return "";
  return /^<(local-command|bash-)/.test(cleaned) || cleaned.startsWith("[Request interrupted") ? "" : newCommand(cleaned);
}

/** Angle quotes, which are not used here, become “this”. */
export const quotes = (t: string) => t.replace(/\u00ab/g, "“").replace(/\u00bb/g, "”");

/** Windows paths inside a text, made short and with “/”. */
export function shorten(t: string, org: string): string {
  const rootDir = org.replace(/\\/g, "/");
  const above = rootDir.slice(0, rootDir.lastIndexOf("/"));
  const pat = (r: string) => new RegExp(r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\//g, "[\\\\/]+") + "[\\\\/]+([^`\"'\\n<>|*]*)", "gi");
  return newPaths(t.replace(pat(rootDir), (_, r: string) => r.replace(/\\/g, "/")).replace(pat(above), (_, r: string) => r.replace(/\\/g, "/")));
}

const compact = (t: string, n = 90) => { const u = t.replace(/\s+/g, " ").trim(); return u.length > n ? `${u.slice(0, n - 1).trimEnd()}…` : u; };
const site = (u: string) => { try { return new URL(u).hostname.replace(/^www\d?\./, ""); } catch { return tr("steps.aPage"); } };
/** The company's files are named as in the app; the code's, by their own name. */
const tableName = (x: string) => { const k = `tables.${x}`; return hasText(k) ? tr(k) : tr("steps.theData"); };
const nameOf = (r: string) => {
  const technique = /skills\/([\w-]+)\//.exec(r)?.[1];
  if (technique) return tr("steps.technique", { name: technique });
  return /^(company|sales|growth|finance|product|operations|drafts|weeks|videos)\//.test(r) ? `“${fileName(r)}”` : r.split(/[\\/]/).pop() || r;
};

/** A step, told in the past and in the present: “Read Goals” and “Reading Goals”. */
const say = (key: string, what = "") => ({ text: tr(`steps.${key}.done` as Key, { what }), now: tr(`steps.${key}.now` as Key, { what }) });

export function step(b: Block, org: string): Omit<Step, "id" | "t" | "agent"> {
  const i = b.input ?? {};
  const s = (k: string) => (typeof i[k] === "string" ? (i[k] as string) : "");
  const full = shorten(s("file_path"), org).replace(/^\.\//, "");
  // What is outside this folder is named, but cannot be opened from here.
  const filePath = /^[A-Za-z]:|^\/|^~|^\.\./.test(full) ? undefined : full;
  const file = nameOf(full);
  switch (b.name) {
    case "Read": return { type: "read", ...say("read", file), path: filePath };
    case "Write": return { type: "wrote", ...say("wrote", file), path: filePath };
    case "Edit": return { type: "wrote", ...say("edited", file), path: filePath };
    case "Glob": case "Grep": return { type: "searched", ...say("searched"), detail: s("pattern") };
    case "WebSearch": return { type: "web", ...say("web", compact(s("query"), 80)) };
    case "WebFetch": return { type: "opened", ...say("opened", site(s("url"))), detail: s("url") };
    case "Skill": return { type: "read", ...say("skill", s("skill")) };
    case "Agent": case "Task": { const who = newPerson(s("subagent_type")), k = `agents.${who}.name`; return { type: "asked", ...say("asked", hasText(k) ? tr(k) : who || tr("steps.anotherAgent")), helper: who, detail: s("prompt") }; }
    case "Bash": case "PowerShell": {
      const c = newCall(s("command")), ran = (x: string) => new RegExp(`org\\.py"? ${x}\\b`).test(c);
      const value = /org\.py"? (list|add|set|remove) (\w+)/.exec(c);
      if (value) return { type: value[1] === "list" ? "checked" : "noted", ...say(value[1], tableName(value[2])), detail: c };
      if (ran("search")) return { type: "searched", ...say("searched"), detail: c };
      const key = ["check", "reading", "calc", "status"].find(ran) ?? (/check\.mjs/.test(c) ? "tests" : /video\.mjs"? final/.test(c) ? "render" : /video\.mjs/.test(c) ? "frames" : undefined);
      return key ? { type: "checked", ...say(key), detail: c } : { type: "other", ...say("console"), detail: c };
    }
    default: return { type: "other", ...say("tool", b.name?.startsWith("mcp__") ? b.name.split("__")[1].replace(/[-_]/g, " ") : b.name ?? tr("steps.aTool")) };
  }
}

export function stepsOf(ls: Line[], agent: AgentId, org: string): { steps: Step[]; final?: { t: number; text: string } } {
  const steps: Step[] = [];
  const byId = new Map<string, Step>();
  let final: { t: number; text: string } | undefined;
  for (const l of ls) {
    if (l.type !== "assistant" && l.type !== "user") continue;
    const at = Date.parse(l.timestamp ?? "") || 0;
    const c = l.message?.content;
    if (!Array.isArray(c)) continue;
    c.forEach((b, n) => {
      const id = b.id ?? `${l.uuid}-${n}`;
      if (l.type === "user") {
        const p = b.type === "tool_result" && b.is_error && b.tool_use_id && byId.get(b.tool_use_id);
        if (p) p.failed = true;
      } else if (b.type === "tool_use") {
        const p: Step = { id, t: at, agent, ...step(b, org) };
        steps.push(p); byId.set(id, p);
      } else if (b.type === "thinking" && b.thinking?.trim()) {
        steps.push({ id, t: at, agent, type: "thought", ...say("thought"), detail: b.thinking.trim() });
      } else if (b.type === "text" && b.text?.trim()) {
        const text = shorten(b.text.trim(), org);
        if (l.message?.stop_reason === "tool_use") steps.push({ id, t: at, agent, type: "said", text });
        else final = { t: at, text };
      }
    });
  }
  return { steps, final };
}

/** The person's requests in order, each with its reply and the full instructions the agent received. */
export function turnsOf(ls: Line[], org: string): Turn[] {
  const turns: Turn[] = [];
  const fresh = (request: string, at: number) => {
    const u = turns.at(-1);
    // Claude logs the same request twice: when it is queued and when it is taken.
    if (u && !u.reply && u.request === request) return;
    turns.push({ request, t: at, steps: [] });
  };
  for (const l of ls) {
    const at = Date.parse(l.timestamp ?? "") || 0;
    const u = turns.at(-1);
    if (l.isCompactSummary) continue; // The person never wrote it.
    if (l.type === "queue-operation" && l.operation === "enqueue" && l.content) {
      const p = cleanRequest(l.content);
      if (p) fresh(p, at);
    } else if (l.type === "user" && l.message) {
      const c = l.message.content;
      const text = typeof c === "string" ? c : c.filter((b) => b.type === "text").map((b) => b.text).join("\n");
      if (!text) continue;
      if (l.isMeta) { if (u && text.startsWith("Base directory for this skill")) u.prompt = shorten(text.split("\n").slice(1).join("\n").trim(), org); continue; }
      const p = cleanRequest(text);
      if (p) fresh(p, at);
    } else if (l.type === "system" && l.subtype === "local_command" && u) {
      const r = /<local-command-stdout>([\s\S]*?)<\/local-command-stdout>/.exec(l.content ?? "");
      if (r?.[1].trim()) u.reply = shorten(r[1].trim(), org);
    }
  }
  return turns;
}
