/** What the team solves without anyone watching: retry what failed, fix what the check flagged and wait when the limit is used up. */
import { engine } from "./engines.ts";
import { tr } from "./i18n.ts";
import { column } from "./plan.ts";
import type { Draft, Org, Task, Job } from "./types";

const MIN = 60_000, DAY = 1440 * MIN;
/** Failures that are not about the work: the limit is used up, the session ended or the program is missing. Insisting right away does not help, but later it does. */
const WAITS = /limit|quota|cupo|credit|balance|overloaded|\/login|log ?in|unauthori|\b(401|402|429|529)\b|api key|token has expired|no encuentro|no pude abrir|no tiene tu cuenta|cannot find|could not open|not signed in/i;
const NO_QUOTA = /limit|quota|cupo|credit|balance|\b(402|429)\b/i;
const waits = (t: Job) => t.status === "failed" && WAITS.test(t.error ?? "");
/** How long to wait and how many tries, counting the first. */
const HOLD = 60 * MIN, A_WHILE = 10 * MIN, TIMES = 2, TIMES_NO_QUOTA = 6;

/** Until when nobody starts on their own, and why. If the last unattended job failed because of the limit or the account, the next would fail the same way. */
export function onHold(jobs: Job[], now: number): { until: number; why: string } | undefined {
  const u = jobs.filter((t) => t.unattended && t.status !== "running" && t.status !== "stopped").sort((a, b) => b.end - a.end)[0];
  return u && waits(u) && u.end + HOLD > now ? { until: u.end + HOLD, why: NO_QUOTA.test(u.error!) ? tr("errors.noQuota", { name: engine(u.engine).name }) : u.error! } : undefined;
}

/** What started on its own, failed a while ago and is worth another try. What someone stopped or already read stays as it is. */
export function toRetry(o: Pick<Org, "tasks">, jobs: Job[], now: number): { job: Job; task?: Task }[] {
  return jobs.filter((t) => t.unattended && t.status === "failed" && !t.seen && now - t.end < DAY && now - t.end >= (waits(t) ? HOLD : A_WHILE) && t.attempt < (waits(t) ? TIMES_NO_QUOTA : TIMES))
    .map((job) => ({ job, task: o.tasks.find((x) => x.job === job.id) }))
    .filter(({ job, task }) => (task ? column(task, jobs) === "todo" : job.request.startsWith("/") && new Date(job.start).toDateString() === new Date(now).toDateString()));
}

/** What only the person can fix, by the id the check gives it in scripts/org.py. */
const YOURS = ["signature", "do_not_contact", "already_written"];
/** Fresh drafts that do not pass the check and that their writer can fix. Only once, and never one the person already touched. */
export function toCorrect(o: Pick<Org, "drafts">, jobs: Job[], now: number): { draft: Draft; job: Job; warnings: string[] }[] {
  return o.drafts.flatMap((draft) => {
    const warnings = (draft.warnings ?? []).filter((a) => !YOURS.includes(a.id)).map((a) => a.text);
    const job = jobs.filter((t) => t.files.includes(`drafts/${draft.file}`)).sort((a, b) => b.end - a.end)[0];
    return warnings.length && job?.unattended && job.status === "done" && !job.corrected && now - job.end < DAY && Date.parse(draft.date) <= job.end + 2000 ? [{ draft, job, warnings }] : [];
  });
}
