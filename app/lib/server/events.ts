/**
 * What Codex, OpenCode and Grok report while working, turned into the format of Claude's logs: that way the app shows them the same.
 * Pure. app/.data/logs/<id>.jsonl has, for each request, a line of ours (`request`) and then what the program wrote, as it is.
 */
import type { EngineId } from "../engines";
import { quotes, type Block, type Line } from "./log.ts";
import { tr } from "../i18n.ts";

export type RequestText = { type: "request"; engine: Exclude<EngineId, "claude">; content: string; /** The full instructions, if they came from a command. */ prompt?: string; cwd: string; timestamp: string };
type Data = Record<string, unknown>;
const obj = (x: unknown): Data => (x && typeof x === "object" && !Array.isArray(x) ? (x as Data) : {});
const txt = (x: unknown) => (typeof x === "string" ? x : "");

/** The command without the shell wrapping it: `bash -lc 'x'` and `"…pwsh.exe" -Command 'x'` become x. */
export function withoutShell(c: string): string {
  const m = /^(?:"[^"]*"|\S+)\s+(?:-lc|-c|-Command|\/c)\s+([\s\S]+)$/i.exec(c);
  if (!m || !/(bash|zsh|sh|pwsh|powershell|cmd)(\.exe)?"?\s/i.test(c.slice(0, c.length - m[1].length))) return c;
  const x = m[1].trim(), q = x[0];
  return (q === "'" || q === '"') && x.endsWith(q) ? x.slice(1, -1).replace(q === "'" ? /''|'\\''/g : /\\"/g, q) : x;
}
/** Reading a file from the console is reading a file. */
function fromShell(command: string): Block {
  const c = withoutShell(command).trim();
  const reads = /^(?:cat|type|gc|Get-Content(?:\s+-(?:Raw|Encoding\s+\w+))*(?:\s+-(?:Literal)?Path)?|sed\s+-n\s+\S+|head(?:\s+-n?\s*\d+)?|tail(?:\s+-n?\s*\d+)?)\s+(?:"([^"|;&]+)"|'([^'|;&]+)'|([^\s|;&"']+))(?:\s+-(?:Raw|Encoding\s+\w+))*$/i.exec(c);
  if (reads) return { type: "tool_use", name: "Read", input: { file_path: reads[1] ?? reads[2] ?? reads[3] } };
  if (/^(rg|grep|Select-String|Get-ChildItem|gci|ls|dir|find)\b/i.test(c) && !/[|;&]/.test(c)) return { type: "tool_use", name: "Grep", input: { pattern: c } };
  return { type: "tool_use", name: "Bash", input: { command: c } };
}

/** Each program's tools, by the name they have in Claude. */
function toolName(name: string, i: Data): Block {
  const filePath = txt(i.file_path) || txt(i.filePath) || txt(i.target_file) || txt(i.path);
  const from = (name: string, input: Data): Block => ({ type: "tool_use", name, input });
  switch (name) {
    case "read": case "read_file": return from("Read", { file_path: filePath });
    case "write": return from("Write", { file_path: filePath });
    case "edit": case "search_replace": case "patch": case "apply_patch": return from("Edit", { file_path: filePath });
    case "bash": case "shell": case "run_terminal_command": case "run_terminal_cmd": return fromShell(txt(i.command));
    case "grep": case "glob": case "list": case "list_dir": return from("Grep", { pattern: txt(i.pattern) || txt(i.target_directory) || filePath });
    case "webfetch": case "web_fetch": return from("WebFetch", { url: txt(i.url) });
    case "websearch": case "web_search": return from("WebSearch", { query: txt(i.query) });
    default: return from(name, i);
  }
}
/** What is not work but the program's notes to itself. */
const NOISE = new Set(["todowrite", "todo_write", "invalid", "todo_list"]);

function split(text: string): { request: RequestText; events: Data[] }[] {
  const turns: { request: RequestText; events: Data[] }[] = [];
  for (const l of text.split("\n")) {
    if (!l.trim()) continue;
    let d: Data;
    try { d = obj(JSON.parse(quotes(l))); } catch { continue; } // the last line may be half written
    if (d.type === "pedido") d = { ...d, type: "request", engine: d.motor }; // From before 0.3.0.
    if (d.type === "request") turns.push({ request: d as unknown as RequestText, events: [] });
    else turns.at(-1)?.events.push(d);
  }
  return turns;
}

/** A block of what it did, with its time; and whether something failed or it already finished. */
type DoneMark = { block?: Block; t?: number; failed?: string; end?: boolean };

function fromCodex(e: Data, seen: Set<string>): DoneMark[] {
  if (e.type === "turn.completed" || e.type === "turn.failed") return [{ end: true }];
  const i = obj(e.item), id = txt(i.id), fresh = !seen.has(id);
  if (e.type !== "item.started" && e.type !== "item.completed") return [];
  const bad = e.type === "item.completed" && (i.status === "failed" || i.status === "declined" || (typeof i.exit_code === "number" && i.exit_code !== 0));
  const withThis = (bs: Block[]): DoneMark[] => { seen.add(id); return [...(fresh ? bs.map((b, n) => ({ block: { ...b, id: `${id}-${n}` } })) : []), ...(bad ? bs.map((_, n) => ({ failed: `${id}-${n}` })) : [])]; };
  switch (i.type) {
    case "agent_message": return e.type === "item.completed" ? [{ block: { type: "text", text: txt(i.text) } }] : [];
    case "reasoning": return e.type === "item.completed" ? [{ block: { type: "thinking", thinking: txt(i.text) } }] : [];
    case "command_execution": return withThis([fromShell(txt(i.command))]);
    case "file_change": return withThis((Array.isArray(i.changes) ? i.changes : []).map(obj).filter((c) => c.kind !== "delete").map((c) => ({ type: "tool_use", name: c.kind === "add" ? "Write" : "Edit", input: { file_path: txt(c.path) } })));
    // The search is only known at the end: it comes empty when it starts.
    case "web_search": { if (e.type !== "item.completed") return []; const a = obj(i.action), url = txt(a.url); return withThis([url ? toolName("web_fetch", { url }) : toolName("web_search", { query: txt(i.query) || txt(a.query) })]); }
    default: return [];
  }
}
function fromOpenCode(e: Data): DoneMark[] {
  const p = obj(e.part), t = typeof e.timestamp === "number" ? e.timestamp : undefined;
  if (e.type === "text") return [{ t, block: { type: "text", text: txt(p.text) } }];
  if (e.type === "reasoning") return [{ t, block: { type: "thinking", thinking: txt(p.text) } }];
  if (e.type === "step_finish") return p.reason === "tool-calls" ? [] : [{ t, end: true }];
  if (e.type !== "tool_use" || NOISE.has(txt(p.tool))) return [];
  const s = obj(p.state), id = txt(p.callID);
  return [{ t, block: { ...toolName(txt(p.tool), obj(s.input)), id } }, ...(s.status === "error" ? [{ t, failed: id }] : [])];
}
function fromGrok(e: Data): DoneMark[] {
  if (e.type === "result") return [{ end: true }];
  const c = obj(e.message).content;
  if (!Array.isArray(c)) return [];
  return c.map(obj).flatMap((b): DoneMark[] => {
    if (e.type === "user") return b.type === "tool_result" && b.is_error ? [{ failed: txt(b.tool_use_id) }] : [];
    if (b.type === "text" || b.type === "thinking") return [{ block: b as unknown as Block }];
    return (b.type === "tool_use" || b.type === "server_tool_use") && !NOISE.has(txt(b.name)) ? [{ block: { ...toolName(txt(b.name), obj(b.input)), id: txt(b.id) } }] : [];
  });
}

export const isOurs = (text: string) => /^\{"type":"(request|pedido)"/.test(text);

/** The whole log as Claude would write it. */
export function translateEvents(text: string): Line[] {
  const output: Line[] = [];
  split(text).forEach(({ request: p, events }, turn) => {
    const start = Date.parse(p.timestamp) || 0, seen = new Set<string>();
    let t = start;
    const line = (type: "user" | "assistant", content: Line["message"] extends infer M ? (M extends { content: infer C } ? C : never) : never, extra: Partial<Line> = {}, halted: string | null = null) =>
      output.push({ type, timestamp: new Date(t).toISOString(), cwd: p.cwd, uuid: `${turn}-${output.length}`, message: { role: type, stop_reason: halted, content }, ...extra });
    line("user", p.content);
    if (p.prompt) line("user", `Base directory for this skill\n${p.prompt}`, { isMeta: true });
    const parts = events.flatMap((e) => (p.engine === "codex" ? fromCodex(e, seen) : p.engine === "opencode" ? fromOpenCode(e) : fromGrok(e)));
    const end = parts.some((h) => h.end), last = parts.findLastIndex((h) => h.block && h.block.type !== "thinking");
    parts.forEach((h, n) => {
      t = Math.max(t + 1, h.t ?? 0); // Those that do not give a time stay in order, from when they were asked.
      if (h.failed) line("user", [{ type: "tool_result", tool_use_id: `${turn}-${h.failed}`, is_error: true }]);
      if (h.block) line("assistant", [{ ...h.block, id: h.block.id ? `${turn}-${h.block.id}` : undefined }], {}, h.block.type === "text" && end && n === last ? "end_turn" : "tool_use");
    });
  });
  return output;
}

/** Which program that conversation runs on, and what it calls it in order to continue. */
export function sessionOf(text: string): { engine?: RequestText["engine"]; session?: string } {
  const ts = split(text), engine = ts.at(-1)?.request.engine;
  for (const e of ts.flatMap((x) => x.events)) { const s = txt(e.thread_id) || txt(e.sessionID) || txt(e.session_id); if (s) return { engine, session: s }; }
  return { engine };
}

/** Why the last request failed, in the program's words. */
export function errorOf(text: string): string | undefined {
  const u = split(text).at(-1);
  for (const e of [...(u?.events ?? [])].reverse()) {
    if (e.type === "turn.failed" || e.type === "error") { const x = obj(e.error); return (txt(e.message) || txt(x.message) || txt(obj(x.data).message) || txt(x.name)).slice(0, 300) || undefined; }
    if (e.type === "result" && e.is_error) { const m = txt(e.result) || txt((e.errors as unknown[] | undefined)?.[0]); return m === "cancelled" ? tr("jobs.notAllowed") : m.slice(0, 300) || undefined; }
  }
}
