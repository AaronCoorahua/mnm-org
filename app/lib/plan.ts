import { tr } from "./i18n.ts";
import type { TaskStatus, Handover, Person, Task, Job, JobDetail } from "./types";

export const COLUMNS: { id: TaskStatus; readonly text: string }[] = (["todo", "doing", "review", "done"] as const).map((id) => ({ id, get text() { return tr(`statuses.${id}`); } }));

type Progress = Pick<Job, "id" | "status">;
/** Where a task goes. If an agent has it, its job says so and nobody has to move it by hand. */
export function column(t: Task, jobs: Progress[] = []): TaskStatus {
  if (t.status !== "doing" || !t.job) return t.status;
  const e = jobs.find((x) => x.id === t.job)?.status;
  return e === "done" ? "review" : e === "failed" || e === "stopped" ? "todo" : "doing";
}

/** What the owner always looks at, whatever the agent says: what goes out, what the company says about itself and money. */
const ALWAYS = /^(drafts|videos|company|finance)\//;
/** Whether an agent's task closes without the owner: nobody has to decide anything, they did not ask for it themselves, and nothing it touched goes out or is money. */
export function closesAlone(t: Task, job: Pick<JobDetail, "files" | "turns">): boolean {
  const money = job.turns.some((u) => u.steps.some((p) => p.type === "noted" && /org\.py"? (add|set|remove) (cash|bills)\b/.test(p.detail ?? "")));
  return t.decide === "no" && t.requester !== "owner" && t.assignee !== "owner" && t.assignee !== "finance" && !money && !job.files.some((f) => ALWAYS.test(f));
}

export const previousTasks = (t: Task, all: Task[]) => t.depends_on.split(",").flatMap((id) => all.find((x) => x.id === id) ?? []);
/** What has to finish before it can start. */
export const lacks = (t: Task, all: Task[]) => previousTasks(t, all).filter((x) => x.status !== "done");
/** What can go on when that one finishes. */
export const wakes = (id: string, all: Task[], today: string) => {
  const later = all.map((t) => (t.id === id ? { ...t, status: "done" as const } : t));
  return later.filter((t) => t.status === "todo" && !t.job && t.depends_on.split(",").includes(id) && (t.fixed !== "yes" || t.start <= today) && !lacks(t, later).length);
};
/** The agents' tasks that are due and wait for nobody. */
export const lists = (all: Task[], today: string, jobs: Progress[] = []) => all.filter((t) => t.assignee !== "owner" && column(t, jobs) === "todo" && !t.job && t.start <= today && !lacks(t, all).length);

// ── days ──────────────────────────────────────────────────────────────
// Dates are “2027-01-05”, with no time: they are counted in UTC so no clock change moves a day.
const DAY = 86_400_000;
const n = (f: string) => Date.parse(`${f}T00:00:00Z`) / DAY;
export const addDays = (f: string, days: number) => new Date((n(f) + days) * DAY).toISOString().slice(0, 10);
export const between = (a: string, b: string) => n(b) - n(a);
/** 0 is Monday. */
export const weekdayOf = (f: string) => (new Date(n(f) * DAY).getUTCDay() + 6) % 7;
/** From a Monday to a Sunday, with room for every task and at least four weeks. */
export function range(ts: Task[], today: string) {
  const since = [today, ...ts.map((t) => t.start)].sort()[0], until = [addDays(today, 27), ...ts.map((t) => t.due)].sort().at(-1)!;
  const monday = addDays(since, -weekdayOf(since)), sunday = addDays(until, 6 - weekdayOf(until));
  return Array.from({ length: between(monday, sunday) + 1 }, (_, i) => addDays(monday, i));
}

// ── who hands what to whom ───────────────────────────────────────────
const FOLDER: Record<string, Person> = { sales: "sales", growth: "growth", videos: "video", finance: "finance", operations: "operations", product: "product" };
/** By the type in its name. The Spanish ones are from before 0.3.0. */
const DRAFT: [RegExp, Person][] = [[/-(email|message|proposal|correo|mensaje|propuesta)/, "sales"], [/-(post|publicacion)/, "growth"], [/-(support|soporte)/, "operations"]];
/** Who owns a company file, or undefined if it is everyone's. */
export function owner(filePath: string): Person | undefined {
  const [c, ...rest] = filePath.split("/");
  if (c === "drafts") return DRAFT.find(([r]) => r.test(filePath))?.[1];
  if (c === "weeks") return FOLDER[rest.at(-1)?.replace(/\.md$/, "") ?? ""] ?? "coordinator";
  return FOLDER[c];
}
/** The same file handed over ten times in a day is one handover: the last one stays. */
export function withoutRepeats(ps: Handover[]): Handover[] {
  const seen = new Set<string>();
  return [...ps].sort((a, b) => b.t - a.t).filter((p) => { const k = `${p.from}|${p.to}|${p.what}|${new Date(p.t).toDateString()}`; return !seen.has(k) && seen.add(k); });
}
