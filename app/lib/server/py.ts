import "server-only";
import { execFile, spawnSync } from "node:child_process";
import { ORG, PYTHON } from "./paths";
import { tr } from "../i18n";

/** A message for the person. Any other error is logged and not told in detail. */
export class Notice extends Error {}

/** The rules and the data live in scripts/org.py. Here we only ask it. */
export function py(...args: string[]): Promise<string> {
  return new Promise((ok, bad) => execFile(PYTHON, ["scripts/org.py", ...args], { cwd: ORG, encoding: "utf8", windowsHide: true, timeout: 60_000, maxBuffer: 20e6, env: { ...process.env, PYTHONIOENCODING: "utf-8" } },
    (e, output, error) => (e ? bad(new Notice(error.trim().split("\n").pop() || tr("errors.cannotRead"))) : ok(output))));
}

/** What each agent has to remember. If it cannot be read, it works without it. */
export function learned(): Record<string, string[]> {
  try { return JSON.parse(spawnSync(PYTHON, ["scripts/org.py", "learned"], { cwd: ORG, encoding: "utf8", windowsHide: true, timeout: 20_000, env: { ...process.env, PYTHONIOENCODING: "utf-8" } }).stdout); } catch (e) { console.error("memory:", e); return {}; }
}

let waits: NodeJS.Timeout | undefined;
let queue: Promise<unknown> = Promise.resolve();
/** Leaves a version of everything in the history, one at a time. Several changes in a row are one version. */
export function saveHistory(what: string, inSeconds = 20) {
  clearTimeout(waits);
  waits = setTimeout(() => { queue = queue.then(() => py("save", what)).catch((e) => console.error("history:", e)); }, inSeconds * 1000);
}
