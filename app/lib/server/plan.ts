import "server-only";
import { person } from "../agents";
import { FROM_PLAN } from "../phrases";
import { closesAlone, previousTasks, column } from "../plan";
import type { Org, Task } from "../types";
import { writeTask, org } from "./org";
import { Notice } from "./py";
import { detail, launchJob, markSeen } from "./jobs";
import { tr } from "../i18n";

/** What the agent receives: its brief and what the ones before left ready. That is how they hand over the work. */
function assignment(t: Task, all: Task[]) {
  const earlier = previousTasks(t, all).map((x) => {
    const done = x.job ? detail(x.job) : undefined;
    const files = done?.files.filter((a) => !/\/frames\//.test(a)) ?? [];
    return [`- ${x.assignee === "owner" ? "The owner" : person(x.assignee).name}: ${x.title}${x.status === "done" ? "" : " (not finished yet)"}.`, x.note && `  Note: ${x.note}`, x.assignee === "owner" && x.result && `  What happened: ${x.result}`, files.length && `  Left: ${files.join(", ")}`, done?.reply && `  Answered: ${done.reply.slice(0, 1200)}`].filter(Boolean).join("\n");
  });
  return `${t.brief || t.title}${FROM_PLAN} task ${t.id}, “${t.title}”, due ${t.due}. If you see it is already done, in full or in part, do not repeat it: say so and do only what is missing. When you finish, if the owner has nothing to decide, read or send, run “python scripts/org.py set tasks ${t.id} --decide no” and the task closes on its own. If in doubt, do not.${t.note ? `\nNote: ${t.note}` : ""}${earlier.length ? `\nWhat comes before:\n${earlier.join("\n")}` : ""}`;
}

/** What the app shows, with the plan up to date: if a task's agent already finished, it is written down so the others know too. */
export async function upToDate(): Promise<Org> {
  const o = await org();
  for (const t of o.tasks) {
    const job = detail(t.job), at = column(t, job ? [job] : []);
    if (at === t.status) continue;
    const alone = at === "review" && Boolean(job) && closesAlone(t, job!), status = alone ? "done" as const : at;
    // What it achieved stays in the plan, which is what the other agents read.
    const achieved = at === "review" && t.assignee !== "owner" && job?.reply ? { result: job.reply.slice(0, 400) } : {};
    await writeTask("set", t.id, { status, ...achieved });
    if (alone) markSeen(job!.id); // It stays in the history and in the plan, without asking to be reviewed.
    Object.assign(t, { status }, achieved);
  }
  return o;
}

// Global: the routine and the button may come from different parts of the server and have to share the same queue.
const row = globalThis as unknown as { orgTurn?: Promise<unknown> };
/** Puts the agents of those tasks to work. If they do not all fit at once, it starts the ones it can and says so. One click at a time: a double click does not launch them twice. */
export function start(ids: string[], unattendedRun = false) {
  const r = (row.orgTurn ?? Promise.resolve()).then(() => launch(ids, unattendedRun));
  row.orgTurn = r.catch(() => {});
  return r;
}

async function launch(ids: string[], unattendedRun: boolean) {
  const { tasks } = await org();
  const started: string[] = [];
  let notice: string | undefined;
  for (const id of ids) {
    const t = tasks.find((x) => x.id === id);
    if (!t) { notice = tr("errors.taskGone"); continue; }
    if (t.assignee === "owner") { notice = tr("errors.taskYours"); continue; }
    const before = t.job ? detail(t.job) : undefined;
    if (before && column(t, [before]) === "doing") { notice = tr("errors.taskRunning"); continue; }
    try {
      const job = await launchJob(assignment(t, tasks), t.assignee, undefined, unattendedRun, unattendedRun && before?.status === "failed" ? { attempt: before.attempt + 1 } : {});
      started.push(id);
      await writeTask("set", id, { status: "doing", job, decide: "yes" });
    } catch (e) {
      if (!(e instanceof Notice)) throw e;
      notice = e.message;
      break;
    }
  }
  if (!started.length && notice) throw new Notice(notice);
  return { started, notice };
}

/** You answered the agent of an unfinished task: it is in progress again. */
export async function resume(before: string, job: string) {
  const t = (await org()).tasks.find((x) => x.job === before && x.status !== "done");
  if (t) await writeTask("set", t.id, { status: "doing", job, decide: "yes" });
}
