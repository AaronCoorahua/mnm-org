import "server-only";
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import type { Projects } from "../types";
import { permissionsOf, whyNot } from "./permissions";
import { Notice, saveHistory } from "./py";
import { ORG } from "./paths";
import { tr } from "../i18n";

/** The folders of what the company sells: paths from MNM Org, like ../my-app. Kept apart from company.json so no agent can add one for itself. */
const FILE_PATH = path.join(ORG, "company", "projects.json");
function saved(): string[] { try { const l: unknown = JSON.parse(readFileSync(FILE_PATH, "utf8")); return Array.isArray(l) ? l.filter((x) => typeof x === "string") : []; } catch { return []; } }

/** The real folder, or why it does not work. */
function inspect(filePath: string): { full: string; reason?: string } {
  const full = path.resolve(ORG, filePath);
  if (!existsSync(full)) return { full, reason: tr("projects.notFound") };
  if (!statSync(full).isDirectory()) return { full, reason: tr("projects.isFile") };
  const real = realpathSync.native(full);
  return { full: real, reason: whyNot(real, realpathSync.native(ORG), realpathSync.native(homedir()), existsSync(path.join(real, ".git"))) };
}
const fromOrg = (full: string) => path.relative(realpathSync.native(ORG), full).replace(/\\/g, "/");

/** The repositories next to MNM Org, or the one containing it. */
function nearby(): string[] {
  const above = path.dirname(ORG);
  let neighbors: string[] = [];
  try { neighbors = readdirSync(above, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(above, e.name)); } catch { /* no permission to look there */ }
  return [above, ...neighbors].filter((c) => existsSync(path.join(c, ".git"))).map(inspect).filter((m) => !m.reason).map((m) => fromOrg(m.full));
}

export function projects(): Projects {
  const linkedProjects = saved().map((filePath) => { const { full, reason } = inspect(filePath); return { path: filePath, name: path.basename(full), reason }; });
  return { linked: linkedProjects, nearby: nearby().filter((r) => !linkedProjects.some((s) => s.path === r)).map((filePath) => ({ path: filePath, name: path.basename(path.resolve(ORG, filePath)) })) };
}

export function link(text: string) {
  const t = text.trim().replace(/^["']|["']$/g, "").replace(/^~(?=$|[\\/])/, () => homedir()); // Windows copies paths in quotes.
  if (!t) throw new Notice(tr("projects.sayWhere"));
  if (/^(https?:|git@|github\.com)/i.test(t)) throw new Notice(tr("projects.isOnline"));
  const { full, reason } = inspect(t);
  if (reason) throw new Notice(reason);
  const filePath = fromOrg(full), existing = saved();
  if (existing.includes(filePath)) throw new Notice(tr("projects.alreadyLinked"));
  save([...existing, filePath], `Project linked: ${filePath}`);
}
export const unlink = (filePath: string) => save(saved().filter((r) => r !== filePath), `Project removed: ${filePath}`);
function save(list: string[], what: string) { writeFileSync(FILE_PATH, `${JSON.stringify(list, null, 2)}\n`); saveHistory(what); }

/** What is added to a job so it can read them. Checked every time: a folder may be moved. */
export function projectPermissions() {
  const folders = saved().map(inspect).filter((m) => !m.reason).map((m) => m.full), ps = folders.map((c) => permissionsOf(c, realpathSync.native(ORG)));
  return { folders: folders.map((c) => c.replace(/\\/g, "/")), allow: ps.flatMap((p) => p.allow), deny: ps.flatMap((p) => p.deny), settings: JSON.stringify({ claudeMdExcludes: ps.flatMap((p) => p.notLoaded) }) };
}
