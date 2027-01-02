import { previousTasks, column, lacks, lists, addDays } from "./plan.ts";
import type { AgendaItem, Customer, Draft, Org, Piece, Task, Job } from "./types";

/** Asking where to start and wrapping up the day are answered on the Today screen itself: they are not something to review. */
export const routine = (t: Pick<Job, "request">, which = "today|wrap-up") => new RegExp(`^/(${which})\\b`).test(t.request);

export type ToReview = { draft?: Draft; task?: Task; job?: Job };
/** One line of what is up to the person: something to review, a task of theirs or a customer's next step. */
export type Turn = { now: boolean; item?: AgendaItem; review?: ToReview; task?: Task; customer?: Customer; /** Something published that still has to be told how it went. */ piece?: Piece };
/** What the person has to do with it: send, publish or anything else. The order of the list does not depend on it. */
export const actOf = (x: Turn): "send" | "publish" | "do" => (x.review?.draft ? (x.review.draft.header.type === "post" ? "publish" : "send") : x.piece ? "publish" : "do");

/** What Today shows, each thing only once: if a job left a draft, the draft is reviewed; if it belongs to a task, the task. */
export function myDay(o: Org, jobs: Job[] = []) {
  const from = (t: Task) => jobs.find((x) => x.id === t.job);
  const withTask = new Set(o.tasks.filter((t) => t.status !== "done").map((t) => t.job));
  const left = (t: Job | undefined, b: Draft) => Boolean(t?.files.includes(`drafts/${b.file}`));
  const withDraft = (t?: Job) => o.drafts.some((b) => left(t, b));
  const ofAgent = o.tasks.filter((t) => t.assignee !== "owner");
  const mine = o.tasks.filter((t) => t.assignee === "owner" && t.status !== "done" && !lacks(t, o.tasks).length).sort((a, b) => a.due.localeCompare(b.due));
  const correcting = (b: Draft) => jobs.some((t) => t.status === "running" && t.request.includes(b.file));
  const review: ToReview[] = [
    ...o.drafts.filter((b) => !correcting(b)).map((b) => { const task = ofAgent.find((t) => column(t, jobs) === "review" && left(from(t), b)); return { draft: b, task, job: task && from(task) }; }),
    ...ofAgent.filter((t) => column(t, jobs) === "review" && !withDraft(from(t))).map((t) => ({ task: t, job: from(t) })),
    ...jobs.filter((t) => !t.seen && !routine(t) && !withTask.has(t.id) && (t.status === "failed" || (t.status === "done" && !withDraft(t)))).map((t) => ({ job: t })),
  ];
  const turn = o.agenda.flatMap((item): Turn[] => {
    const customer = item.kind === "customer" ? o.customers.find((x) => x.id === item.id) : undefined;
    if (item.file) { const r = review.find((x) => x.draft?.file === item.file); return r ? [{ now: item.now, item, review: r, customer }] : []; }
    const task = item.kind === "task" ? o.tasks.find((t) => t.id === item.id) : undefined;
    const piece = item.kind === "piece" ? o.content.find((p) => p.id === item.id) : undefined;
    return task || customer || piece ? [{ now: item.now, item, task, customer, piece }] : [];
  });
  return {
    review,
    /** All of it in one order, the one scripts/org.py gives. What finished without leaving a text goes after what is for today. */
    turn: [...turn.filter((x) => x.now), ...review.filter((r) => !r.draft).map((r): Turn => ({ now: true, review: r })), ...turn.filter((x) => !x.now)],
    now: mine.filter((t) => t.start <= o.today),
    soon: mine.filter((t) => t.start > o.today && t.start <= addDays(o.today, 3)),
    runningJobs: jobs.filter((t) => t.status === "running" && !routine(t)),
    lists: lists(o.tasks, o.today, jobs),
    failedOnes: ofAgent.filter((t) => t.job && column(t, jobs) === "todo"),
    next: ofAgent.filter((t) => t.status === "todo" && !t.job && t.start > o.today).sort((a, b) => a.start.localeCompare(b.start))[0] as Task | undefined,
  };
}

/** How long a similar request usually takes, in milliseconds: the middle one of the previous ones. */
export function usually(jobs: Job[], similarity: (t: Job) => boolean): number | undefined {
  const ms = jobs.filter((t) => t.status === "done" && t.end > t.start && similarity(t)).map((t) => t.end - t.start).sort((a, b) => a - b);
  return ms[Math.floor(ms.length / 2)];
}

/** Tasks that can start without anyone touching anything: they are due, and what goes before is done or was finished by another agent without leaving a text to approve. */
export function startable(o: Org, jobs: Job[] = []): Task[] {
  const isFinished = (t: Task) => t.status === "done" || (t.assignee !== "owner" && column(t, jobs) === "review" && !o.drafts.some((b) => jobs.find((x) => x.id === t.job)?.files.includes(`drafts/${b.file}`)));
  return o.tasks.filter((t) => t.assignee !== "owner" && t.status === "todo" && !t.job && t.start <= o.today && previousTasks(t, o.tasks).every(isFinished));
}
