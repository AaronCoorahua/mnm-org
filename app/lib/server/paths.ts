import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

/** The Python command: python on Windows and python3 elsewhere. */
export const PYTHON = process.env.ORG_PYTHON ?? (process.platform === "win32" ? "python" : "python3");
export const ORG = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "..");
export const DATA_DIR = path.join(ORG, "app", ".data");
/** Which version of the app is built. */
export function version(): string { try { return readFileSync(path.join(ORG, "app", ".next", "BUILD_ID"), "utf8"); } catch { return ""; } }
/** Where Claude keeps the log of each session opened in this folder. */
const logsOf = (folder: string) => path.join(homedir(), ".claude", "projects", folder.replace(/[^a-zA-Z0-9]/g, "-"));
export const LOGS = logsOf(ORG);

/** Claude deletes its logs after 30 days: a copy of the ones launched from the app stays here. */
export const LOG_COPY = path.join(DATA_DIR, "logs");

export const FOLDERS = ["company", "sales", "growth", "finance", "product", "operations", "drafts", "weeks", "videos"];
const TYPES: Record<string, string> = { ".md": "text", ".csv": "text", ".txt": "text", ".json": "text", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".mp4": "video/mp4" };

/** Full path of a file the app may show, or null. Nothing outside the work folders. */
export function visibleFile(filePath: string): { full: string; type: string } | null {
  const full = path.resolve(ORG, filePath);
  const within = path.relative(ORG, full).split(path.sep);
  const type = TYPES[path.extname(full).toLowerCase()];
  if (!type || !FOLDERS.includes(within[0]) || within.length < 2 || !existsSync(full)) return null;
  const real = realpathSync.native(full);
  return path.relative(realpathSync.native(ORG), real).split(path.sep)[0] === within[0] ? { full, type } : null;
}

/** What Claude is opened with: nothing from this app or another session, and no API keys, so it always uses the plan. */
export const claudeEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDECODE|CLAUDE_CODE_|NODE_OPTIONS|NEXT_|__NEXT|PORT$)/i.test(k))) as NodeJS.ProcessEnv;

/** The Claude that comes with the VS Code extension, in its newest version; otherwise, the one in PATH. */
export function claude(): string {
  if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
  const ext = path.join(homedir(), ".vscode", "extensions");
  const version = (n: string) => (/claude-code-(\d+)\.(\d+)\.(\d+)/.exec(n) ?? []).slice(1).reduce((s, x) => s * 100000 + Number(x), 0);
  const name = process.platform === "win32" ? "claude.exe" : "claude";
  const found = existsSync(ext) ? readdirSync(ext).filter((n) => n.startsWith("anthropic.claude-code-")).sort((a, b) => version(b) - version(a)) : [];
  return found.map((n) => path.join(ext, n, "resources", "native-binary", name)).find((p) => existsSync(p)) ?? "claude";
}
