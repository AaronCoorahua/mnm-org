/**
 * The orders that open each program other than Claude, so an agent can do the same with all of them: read this folder and the linked
 * projects, write in its own folders and run org.py. Pure: takes paths and returns arguments. Claude's are in jobs.ts.
 */
import path from "node:path";
import type { EngineId } from "../engines";
import { AT_START, SECRETS, RUNS, WRITES, WRITES_SINGLE } from "./permissions.ts";

export type Confinement = {
  org: string; /** Where the .git containing this folder is, if any: OpenCode counts paths from there. */ tree?: string; /** The linked projects: read only. */ projects: string[]; /** Where Python and Node are, so the commands run. */ programs: string[];
  windows: boolean; model?: string; /** It is telling what the company does. */ start: boolean;
  /** The conversation being continued, as that program calls it. */ resumeId?: string; /** The number of a new conversation. */ id: string;
  /** The rules and the agent's card. */ rules: string; request: string; /** Where to leave a file the program will read. */ file: string;
};
export type LaunchOrder = { args: string[]; env: Record<string, string>; /** What is written to the file before opening it. */ save?: string; stdinText: string };

const slashes = (p: string) => p.replace(/\\/g, "/");
const writes = (e: Confinement) => [...WRITES_SINGLE, ...(e.start ? AT_START : [])];
/** What a program that does not separate its instructions from the request is told. */
const together = (e: Confinement) => (e.resumeId ? e.request : `<rules>\n${e.rules}\n</rules>\n\n${e.request}`);

// ── Codex: the operating system enforces the permissions ─────────────

/** A text as TOML wants it. JSON works: it escapes the same. */
const t = (s: string) => JSON.stringify(s);
const table = (o: [string, string][]) => `{${o.map(([k, v]) => `${t(k)}=${t(v)}`).join(",")}}`;

/** The permission profile. Also used by the test that runs before letting you choose it. */
export function codexProfile(e: Pick<Confinement, "projects" | "programs" | "windows" | "start">): string[] {
  const inside: [string, string][] = [[".", "read"], ...WRITES.map((c): [string, string] => [c, "write"]), ...writes(e as Confinement).map((c): [string, string] => [c, "write"]),
    ["videos/base", "read"], ...["", "-journal"].map((f): [string, string] => [`data.db${f}`, "write"]), ["app/.data", "deny"], [".env", "deny"], ["**/.env", "deny"], ["**/.env.*", "deny"]];
  const outside = [...e.programs.map((p): [string, string] => [slashes(p), "read"]), ...e.projects.flatMap((p): [string, string][] => [[slashes(p), "read"], ...SECRETS.filter((c) => !c.startsWith(".git/")).map((c): [string, string] => [`${slashes(p)}/**/${c}`, "deny"])])];
  return ["-c", 'default_permissions="org"', "-c", 'approval_policy="never"',
    "-c", `permissions.org.filesystem={glob_scan_max_depth=8,":minimal"="read",${outside.map(([k, v]) => `${t(k)}=${t(v)},`).join("")}":workspace_roots"=${table(inside)}}`,
    ...(e.windows ? ["-c", 'windows.sandbox="mxc"'] : [])];
}

function codex(e: Confinement): LaunchOrder {
  const args = ["exec", ...(e.resumeId ? ["resume"] : []), "--json", "--ignore-user-config", "--ignore-rules", "--skip-git-repo-check", ...codexProfile(e), "--web-search", "live",
    ...(e.model ? ["-m", e.model] : []), ...(e.resumeId ? [e.resumeId] : []), "-"];
  return { args, env: {}, stdinText: together(e) };
}

// ── OpenCode: it enforces the permissions itself ─────────────────────

/** A path as OpenCode writes it in its rules: from the .git or, without one, from the root of the disk. */
const since = (e: Confinement, p: string) => slashes(e.tree ? path.relative(e.tree, p) : p.replace(/^[A-Za-z]:/, "").replace(/^[\\/]+/, ""));
export function configOpenCode(e: Confinement) {
  const yes = (l: string[]): Record<string, string> => Object.fromEntries(l.map((x) => [x, "allow"])), no = (l: string[]): Record<string, string> => Object.fromEntries(l.map((x) => [x, "deny"]));
  const org = since(e, e.org), here = (c: string) => (org ? `${org}/${c}` : c);
  const from = (o: Record<string, string>) => o;
  const permission = {
    "*": "deny",
    read: from({ "*": "deny", ...yes([org || "*", here("*"), ...e.projects.flatMap((p) => [since(e, p), `${since(e, p)}/*`])]),
      ...no([...["data.db*", "app/.data/*"].map(here), ...SECRETS.flatMap((c) => { const k = c.replace("/**", "/*"); return [k, `*/${k}`]; })]) }),
    // Its search ignores these permissions and shows what is in a .env: searching goes through org.py.
    grep: "deny", glob: "deny", list: "deny", webfetch: "allow", websearch: "allow", todowrite: "allow",
    edit: from({ "*": "deny", ...yes([...WRITES.map((c) => here(`${c}/*`)), ...writes(e).map(here)]), ...no([here("videos/base/*")]) }),
    // The last match wins: at the end goes what could sneak in another command or write elsewhere.
    bash: { "*": "deny", ...yes(RUNS), ...no(["*>*", "*<(*", "*$(*", "*`*"]) },
    external_directory: { "*": "deny", ...yes(e.projects.map((p) => `${slashes(p)}/*`)) },
  };
  return { $schema: "https://opencode.ai/config.json", share: "disabled", autoupdate: false, permission, agent: { org: { mode: "primary", description: "An agent of this company", prompt: e.rules, permission } }, ...(e.model ? { model: e.model } : {}) };
}
function openCode(e: Confinement): LaunchOrder {
  return { args: ["run", "--format", "json", "--pure", "--agent", "org", ...(e.model ? ["--model", e.model] : []), ...(e.resumeId ? ["--session", e.resumeId] : [])],
    save: JSON.stringify(configOpenCode(e)), env: { OPENCODE_CONFIG: e.file, OPENCODE_DISABLE_AUTOUPDATE: "1", OPENCODE_DISABLE_CLAUDE_CODE: "1", OPENCODE_ENABLE_EXA: "1" }, stdinText: e.request };
}

// ── Grok: it enforces the permissions itself, and lets the whole computer be read ─

/** Patterns for every command that does not start like one of these. They have to be spelled out: what Grok merely “is not allowed” to do cuts the whole job short, while what is denied is reported to it and it goes on. */
export function otherCommands(allowed: string[]): string[] {
  const starts = allowed.map((c) => c.replace(/ ?\*$/, "")), output = new Set<string>();
  for (const i of starts) for (let n = 0; n < i.length; n++) {
    const done = i.slice(0, n), remainingNames = starts.filter((x) => x.startsWith(done));
    if (remainingNames.every((x) => x.length > n)) output.add(`${done}[!${[...new Set(remainingNames.map((x) => x[n]))].join("")}]*`);
  }
  for (const i of starts) output.add(`${i}[! ]*`);
  return [...output];
}
/** Patterns that cover the whole computer except these folders. Grok cannot say “only here”, so whatever strays from the way is denied letter by letter. */
export function outsideOf(pathList: string[], windows: boolean): string[] {
  const paths = pathList.map((r) => slashes(r).replace(/\/+$/, "").split("/"));
  /** Any letter but those. The hyphen goes last and the bracket first, or they would be read as something else. A path in different case ends up denied: on Windows it is the same one, but this way nothing slips through. */
  const except = (l: string[]) => `[!${l.filter((x) => x === "]").join("")}${l.filter((x) => x !== "]" && x !== "-").join("")}${l.includes("-") ? "-" : ""}]`;
  const exact = (n: string) => n.replace(/[*?[\]{}!\\]/g, "?");
  const output = new Set<string>();
  /** Everything hanging from `before` that leads to none of the folders. */
  const denies = (before: string, rest: string[][]) => {
    if (rest.some((r) => !r.length)) return; // One of them starts here: everything inside is fine.
    output.add(before.replace(/\/$/, "") || "/"); // Nor the folder above: it would show what else is there.
    const names = [...new Set(rest.map((r) => r[0]))];
    const add = (p: string) => { output.add(`${before}${p}`); output.add(`${before}${p}/**`); };
    const splitNames = (done: string, fileNames: string[]) => {
      const i = fileNames[0].slice(0, done.length).length, remainingNames = fileNames.filter((n) => n.length > i), nextLetters = [...new Set(remainingNames.map((n) => n[i]))];
      const prior = names.length === 1 ? "?".repeat(i) : exact(done);
      if (i && remainingNames.length === fileNames.length) add(prior);
      add(nextLetters.length ? `${prior}${except(nextLetters)}*` : `${prior}?*`);
      for (const c of nextLetters) splitNames(done + c, remainingNames.filter((n) => n[i] === c));
    };
    splitNames("", names);
    for (const n of names) denies(`${before}${names.length === 1 ? "*" : exact(n)}/`, rest.filter((r) => r[0] === n).map((r) => r.slice(1)));
  };
  if (windows) {
    const drives = [...new Set(paths.map((c) => c[0][0].toLowerCase()))];
    output.add(`[!${drives.map((d) => d + d.toUpperCase()).join("")}]:/**`); output.add("/**");
    for (const d of drives) denies(`[${d}${d.toUpperCase()}]:/`, paths.filter((c) => c[0][0].toLowerCase() === d).map((c) => c.slice(1)));
  } else denies("/", paths.map((c) => c.slice(1)));
  return [...output];
}
function grok(e: Confinement): LaunchOrder {
  const org = slashes(e.org), here = (c: string) => `${org}/${c}`;
  const allow = [`Read(${org}/**)`, ...e.projects.map((p) => `Read(${slashes(p)}/**)`), "WebSearch", "WebFetch", ...WRITES.map((c) => `Edit(${here(c)}/**)`), ...writes(e).map((c) => `Edit(${here(c)})`), ...RUNS.map((c) => `Bash(${c})`)];
  // What is not allowed is already not written; what an agent might try is also denied, so it is told and gets on with its work.
  const notOurs = ["*", ...["app", "scripts", "templates", "videos/base", ".claude", ".githooks", ".github", "docs", "backup", "company/agents", "company/examples"].map((c) => `${c}/**`), ...["outreach.md", "models.json", "routines.json", "projects.json", "sender.json", "pace.json"].map((n) => `company/${n}`), ...(e.start ? [] : AT_START)];
  const deny = [...outsideOf([e.org, ...e.projects], e.windows).map((p) => `Read(${p})`), ...otherCommands(RUNS).map((c) => `Bash(${c})`), ...notOurs.map((c) => `Edit(${here(c)})`), ...e.projects.map((p) => `Edit(${slashes(p)}/**)`),
    ...["**/.env", "**/.env.*", here("app/.data/**"), here("data.db*"), ...SECRETS.filter((c) => !c.startsWith(".env")).map((c) => `**/${c}`)].map((p) => `Read(${p})`), "MCPTool"];
  return { args: ["--prompt-file", e.file, "--output-format", "streaming-messages-json", "--permission-mode", "dontAsk", "--tools", "read_file,list_dir,search_replace,write,run_terminal_cmd,web_search,web_fetch,todo_write", "--no-subagents", "--no-memory", "--no-auto-update", ...(e.windows ? [] : ["--sandbox", "strict"]),
    ...(e.model ? ["-m", e.model] : []), ...(e.resumeId ? ["--resume", e.resumeId] : ["--session-id", e.id]), ...allow.flatMap((r) => ["--allow", r]), ...deny.flatMap((r) => ["--deny", r])],
    save: together(e), env: { GROK_CLAUDE_HOOKS_ENABLED: "0", GROK_CLAUDE_MCPS_ENABLED: "0", GROK_CURSOR_HOOKS_ENABLED: "0", GROK_CURSOR_MCPS_ENABLED: "0", GROK_CLAUDE_AGENTS_ENABLED: "0", GROK_CLAUDE_RULES_ENABLED: "0", GROK_CLAUDE_SKILLS_ENABLED: "0", GROK_CURSOR_SKILLS_ENABLED: "0", GROK_CURSOR_RULES_ENABLED: "0" }, stdinText: "" };
}

export const orderFor = (m: Exclude<EngineId, "claude">, e: Confinement): LaunchOrder => ({ codex, opencode: openCode, grok })[m](e);
/** Where a program lives, to let it be read: its folder. */
export const programFolder = (p: string) => slashes(path.dirname(p));
