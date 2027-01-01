import "server-only";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { myDay, startable } from "../today";
import { MAX_MINUTES, ROUTINES, nextRun, isDue, type Settings, type Automatic, type Schedule, type Routine, type LastRun } from "../routines";
import { onHold, toCorrect, toRetry } from "../recovery";
import { upToDate, start, resume } from "./plan";
import { Notice, saveHistory } from "./py";
import { onWake, leaveMessages, messages } from "./clock";
import { DATA_DIR, ORG } from "./paths";
import { stop, launchJob, listJobs, markSeen } from "./jobs";
import { tr } from "../i18n";

// The schedules are yours and stay in the history. No agent can write this file: it is not among what they are allowed.
const SETTINGS = path.join(ORG, "company", "routines.json");
const LAST_RUNS = path.join(DATA_DIR, "routines.json");
/** How many can work at once without anyone having sent them. It leaves room for what the person asks. */
const AT_ONCE = 2;

const readText = <T,>(filePath: string, fallback: T): T => { try { return JSON.parse(readFileSync(filePath, "utf8")); } catch { return fallback; } };
function write(filePath: string, value: unknown) {
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(`${filePath}.tmp`, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(`${filePath}.tmp`, filePath);
}
const settings = (): Settings => ({ active: false, since: 0, cap: 12, routines: {}, ...readText<Partial<Settings>>(SETTINGS, {}) });
const lastRuns = () => readText<Record<string, LastRun>>(LAST_RUNS, {});
const recordLast = (id: string, u: Omit<LastRun, "when">) => write(LAST_RUNS, { ...lastRuns(), [id]: { ...u, when: Date.now() } });
const withSchedule = (r: Routine, a: Settings): Routine => ({ ...r, enabled: a.routines[r.id]?.enabled ?? r.enabled, days: a.routines[r.id]?.days ?? r.days, clock: a.routines[r.id]?.clock ?? r.clock });

const ofToday = () => { const today = new Date().toDateString(); return listJobs().filter((t) => t.unattended && new Date(t.start).toDateString() === today); };

/** Coordination reads what you wrote. It goes first and does not count towards the cap: the person is talking, not an agent. If it cannot start, the message waits. */
async function listen() {
  for (const t of listJobs()) if (t.request.startsWith("/dispatch") && t.status === "done" && !t.seen && /^Nothing to dispatch/i.test(t.reply ?? "")) markSeen(t.id);
  if (listJobs().some((t) => t.status === "running" && t.request.startsWith("/dispatch"))) return true;
  const rs = messages();
  if (!rs.length) return false;
  await launchJob(`/dispatch ${rs.map((r) => `${r.where}:\n${r.text}`).join("\n\n")}`);
  leaveMessages([]);
  return true;
}

/** What happens every minute with the app open, and right away when something finishes or you write: runs what is due and puts to work whoever can go on. */
export async function heartbeat() {
  const a = settings();
  if (!a.active) return;
  if (await listen()) return; // What was written may change the plan: nobody starts until it is dispatched.
  const unattendedRuns = listJobs().filter((t) => t.unattended && t.status === "running");
  for (const t of unattendedRuns) if (Date.now() - t.start > MAX_MINUTES * 60_000) stop(t.id);
  let free = Math.min(AT_ONCE - unattendedRuns.length, a.cap - ofToday().length);
  if (free <= 0) return;

  const now = new Date();
  if (onHold(listJobs(), now.getTime())) return;
  const due = ROUTINES.map((r) => withSchedule(r, a)).filter((r) => isDue(r, Math.max(lastRuns()[r.id]?.when ?? 0, a.since, a.routines[r.id]?.since ?? 0), now)).sort((x, y) => Number(x.atEnd ?? 0) - Number(y.atEnd ?? 0) || x.clock.localeCompare(y.clock));
  const o = await upToDate();
  for (const { draft, job, warnings } of toCorrect(o, listJobs(), now.getTime()).slice(0, free)) {
    await resume(job.id, await launchJob(tr("jobs.fixRequest", { file: draft.file, what: warnings.map((x) => `- ${x}`).join("\n") }), job.agent, job.id, true, { corrected: true }));
    free--;
  }
  for (const { job, task } of toRetry(o, listJobs(), now.getTime()).slice(0, free)) {
    if (task) await start([task.id], true); else await launchJob(job.request, undefined, undefined, true, { attempt: job.attempt + 1 });
    markSeen(job.id); // The one that failed no longer needs looking at.
    free--;
  }
  if (o.startsOn) return; // You asked to start another day: until then nobody begins on their own.
  for (const r of due) {
    if (free <= 0 || (r.atEnd && listJobs().some((t) => t.unattended && t.status === "running"))) return;
    const skipped = r.notNeeded?.(o, myDay(o, listJobs()).review.length);
    if (skipped) { recordLast(r.id, { skipped }); continue; }
    recordLast(r.id, { job: await launchJob(r.request, undefined, undefined, true) });
    free--;
  }
  if (free > 0) { const ids = startable(o, listJobs()).slice(0, free).map((t) => t.id); if (ids.length) await start(ids, true); }
}

/** One clock per server, and one beat at a time. */
export function boot() {
  const g = globalThis as unknown as { orgClock?: NodeJS.Timeout };
  if (g.orgClock) return;
  let busy = false;
  const give = async () => { if (busy) return; busy = true; try { await heartbeat(); } catch (e) { if (!(e instanceof Notice)) console.error("routines:", e); } finally { busy = false; } };
  onWake(() => void give());
  g.orgClock = setInterval(() => void give(), 60_000);
  setTimeout(() => void give(), 5_000);
}

// Windows opens whatever is in this folder at sign-in.
const STARTUP = path.join(process.env.APPDATA ?? "", "Microsoft", "Windows", "Start Menu", "Programs", "Startup", "MNM Org.cmd");
function withWindows(yes: boolean) {
  if (process.platform !== "win32") throw new Notice(tr("errors.onlyWindows"));
  if (yes) writeFileSync(STARTUP, `@echo off\r\nchcp 65001 >nul\r\nstart "" /min "${path.join(ORG, "start.cmd")}"\r\n`);
  else rmSync(STARTUP, { force: true });
}

/** Whether Coordination will read what you write without you calling it. */
export const listens = () => settings().active;

export function automatic(): Automatic {
  const a = settings(), u = lastRuns(), now = new Date();
  return { active: a.active, cap: a.cap, used: ofToday().length, hold: a.active ? onHold(listJobs(), now.getTime()) : undefined, withWindows: process.platform === "win32" ? existsSync(STARTUP) : undefined, routines: ROUTINES.map((r) => withSchedule(r, a)).map((r) => ({ id: r.id, agent: r.agent, name: r.name, what: r.what, enabled: r.enabled, days: r.days, clock: r.clock, lastRun: u[r.id], next: a.active ? nextRun(r, now) : undefined })) };
}

export function adjust(p: { active?: unknown; cap?: unknown; withWindows?: unknown; id?: unknown; schedule?: Partial<Schedule> }) {
  if (typeof p.withWindows === "boolean") return withWindows(p.withWindows);
  const a = settings(), now = Date.now();
  if (typeof p.active === "boolean") { a.active = p.active; a.since = now; } // On start it does not run what already went by today.
  if (Number.isInteger(p.cap) && Number(p.cap) >= 1 && Number(p.cap) <= 40) a.cap = Number(p.cap);
  if (p.id !== undefined) {
    const r = ROUTINES.find((x) => x.id === p.id), h = p.schedule ?? {};
    if (!r) throw new Notice(tr("errors.noRoutine"));
    if (h.clock !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(h.clock)) throw new Notice(tr("errors.timeFormat"));
    if (h.days !== undefined && !(Array.isArray(h.days) && h.days.length && h.days.every((d) => Number.isInteger(d) && d >= 1 && d <= 7))) throw new Notice(tr("errors.pickDay"));
    a.routines[r.id] = { ...a.routines[r.id], ...(typeof h.enabled === "boolean" && { enabled: h.enabled }), ...(h.days && { days: [...new Set(h.days)].sort() }), ...(h.clock && { clock: h.clock }), since: now };
  }
  write(SETTINGS, a);
  saveHistory("Routines");
}

export async function run(id: string) {
  const r = ROUTINES.find((x) => x.id === id);
  if (!r) throw new Notice(tr("errors.noRoutine"));
  const job = await launchJob(r.request);
  recordLast(id, { job });
  return { id: job };
}
