import "server-only";
import { execFile, spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { ENGINES, engine, type EngineId } from "../engines";
import { programFolder, codexProfile } from "./confine";
import { ORG, PYTHON, claude, claudeEnv } from "./paths";
import { tr } from "../i18n";

const WIN = process.platform === "win32";
/** A program and what goes before its arguments: on Windows npm leaves a .cmd, which cannot be opened without a console, so we look for what is behind it. */
export type Program = { bin: string; before: string[] };

/** Where npm leaves each one inside. */
const PACKAGES: Record<Exclude<EngineId, "claude">, string[]> = {
  codex: ["@openai/codex/bin/codex.js"], opencode: ["opencode-ai/bin/opencode.exe", "opencode-ai/bin/opencode"], grok: ["@xai-official/grok/bin/grok-native.exe", "@xai-official/grok/bin/grok"],
};
const toProgram = (p: string): Program => (/\.[cm]?js$/.test(p) ? { bin: process.execPath, before: [p] } : { bin: p, before: [] });
const isFileAt = (p: string) => { try { return statSync(p).isFile(); } catch { return false; } };

function find(id: Exclude<EngineId, "claude">): Program | undefined {
  // Whoever turns Claude off to test the app turns them all off: no test spends from a real account.
  if (process.env.CLAUDE_BIN === "none" && !process.env[`${id.toUpperCase()}_BIN`]) return undefined;
  const said = process.env[`${id.toUpperCase()}_BIN`];
  if (said) return isFileAt(said) ? toProgram(said) : undefined;
  const home = homedir();
  const folders = [...(process.env.PATH ?? "").split(path.delimiter).filter((c) => path.isAbsolute(c)), path.join(home, `.${id}`, "bin"), path.join(home, ".local", "bin"), path.join(home, ".bun", "bin"),
    ...(WIN ? [path.join(process.env.APPDATA ?? home, "npm")] : ["/opt/homebrew/bin", "/usr/local/bin", path.join(home, ".npm-global", "bin")])];
  for (const c of folders) {
    if (!WIN) { const p = path.join(c, id); if (isFileAt(p)) return { bin: p, before: [] }; continue; }
    if (isFileAt(path.join(c, `${id}.exe`))) return toProgram(path.join(c, `${id}.exe`));
    const within = existsSync(path.join(c, `${id}.cmd`)) && PACKAGES[id].map((p) => path.join(c, "node_modules", p)).find(isFileAt);
    if (within) return toProgram(within);
  }
}
const located = new Map<EngineId, { program?: Program; t: number }>();
/** What an engine is opened with, if it is on this computer. */
export function program(id: EngineId): Program | undefined {
  const prior = located.get(id);
  if (prior && Date.now() - prior.t < 30_000) return prior.program;
  let p: Program | undefined;
  if (id === "claude") { const c = claude(); p = path.isAbsolute(c) ? { bin: c, before: [] } : c === "none" || spawnSync(c, ["--version"], { windowsHide: true, timeout: 15_000 }).error ? undefined : { bin: c, before: [] }; }
  else p = find(id);
  located.set(id, { program: p, t: Date.now() });
  return p;
}

/** What any of the others is opened with: nothing from this app or another session, and no API keys, so it uses the account you signed in with. OpenCode keeps them: many people connect their provider there with a key. */
export function envOf(id: EngineId): NodeJS.ProcessEnv {
  const drop = id === "opencode" ? /^OPENCODE_/i : /^(OPENAI_|CODEX_|XAI_|GROK_)/i;
  const remaining = Object.fromEntries(Object.entries(claudeEnv()).filter(([k]) => !drop.test(k) || k === "CODEX_HOME" || k === "GROK_HOME"));
  // OpenCode thinks it is wherever PWD says, not where it is opened.
  return { ...remaining, PWD: ORG, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" } as unknown as NodeJS.ProcessEnv;
}

let ofPrograms: string[] | undefined;
/** The Python and Node folders, so Codex lets the company's commands run. */
export function programFolders(): string[] {
  const r = ofPrograms ? undefined : spawnSync(PYTHON, ["-c", "import sys; print(sys.base_prefix); print(sys.prefix)"], { encoding: "utf8", windowsHide: true, timeout: 15_000 }).stdout;
  return (ofPrograms ??= [...new Set([...(r ?? "").split(/\r?\n/).filter(Boolean), programFolder(process.execPath)])]);
}

const run = (p: Program, args: string[], seconds: number, environment: NodeJS.ProcessEnv, cwd = ORG) =>
  new Promise<{ bad: boolean; output: string }>((ok) => { const h = execFile(p.bin, [...p.before, ...args], { cwd, env: environment, encoding: "utf8", windowsHide: true, timeout: seconds * 1000 }, (e, s, err) => ok({ bad: Boolean(e), output: `${s}\n${err}`.trim() })); h.stdin?.end(); });

const checks = new Map<string, Promise<string | undefined>>();
/** Why an installed engine cannot be used here, or nothing if it works. Tested for real, without spending: Codex is asked to confine itself, and OpenCode has to be one that understands our rules. */
export function whyUnusable(id: EngineId): Promise<string | undefined> {
  const p = program(id);
  if (!p) return Promise.resolve(tr("engines.notFound", { name: engine(id).name }));
  const key = `${id}:${p.bin}:${p.before}`;
  if (!checks.has(key)) checks.set(key, (async () => {
    if (id === "opencode") {
      const v = /(\d+)\.\d+\.\d+/.exec((await run(p, ["--version"], 20, envOf(id), tmpdir())).output)?.[1];
      return v === "1" ? undefined : tr("engines.otherVersion", { version: v ?? tr("engines.noVersion") });
    }
    if (id === "codex") {
      const r = await run(p, ["sandbox", ...codexProfile({ projects: [], programs: programFolders(), windows: WIN, start: false }), "-P", "org", "-C", ORG, "--", ...(WIN ? ["cmd.exe", "/d", "/c", "echo CONFINED"] : ["/bin/sh", "-c", "echo CONFINED"])], 45, envOf(id));
      return r.output.includes("CONFINED") && !r.bad ? undefined : WIN ? tr("engines.oldWindows") : tr("engines.noSandbox");
    }
  })().catch(() => tr("engines.notChecked")));
  return checks.get(key)!.then((x) => { if (x) checks.delete(key); return x; }); // What fails is looked at again: it may be fixed by now.
}

export const installedEngines = () => ENGINES.filter((m) => program(m.id)).map((m) => m.id);
