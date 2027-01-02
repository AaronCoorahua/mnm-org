"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { Face } from "@/components/common/face";
import { person } from "@/lib/agents";
import { useJobs } from "@/lib/api";
import { humanRequest, shortDay } from "@/lib/phrases";
import { column, lacks } from "@/lib/plan";
import { routine } from "@/lib/today";
import type { Job, Org, Person, Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

const row = "-mx-3 flex w-[calc(100%+1.5rem)] items-center gap-4 rounded-2xl px-3 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";
const SHOWN = 12;

function Inside({ face, title, below, right, late, failed, running, done }: { face: Person; title: string; below: string; right?: string; late?: boolean; failed?: boolean; running?: boolean; done?: boolean }) {
  return (
    <>
      <Face id={face} px={44} spinning={running} />
      <span className="min-w-0 flex-1"><span className={cn("line-clamp-2 font-medium", done && "text-muted-foreground")}>{title}</span><span className={cn("line-clamp-2 text-sm", failed ? "text-brand-text" : "text-muted-foreground")}>{below}</span></span>
      {right && <span className={cn("shrink-0 text-sm", late ? "font-medium text-brand-text" : "text-muted-foreground")}>{right}</span>}
    </>
  );
}

/** What each one does: now, next and what is finished. What is up to the owner these days is on Today; here, only what comes later, unless they ask for theirs. */
export function Who({ org: o, who, open }: { org: Org; who?: Person; open: (id: string) => void }) {
  const { data: jobs } = useJobs();
  const [everything, setEverything] = useState(false);
  const jobOf = (t: Task) => jobs?.find((x) => x.id === t.job);
  const inToday = new Set(o.agenda.filter((x) => x.kind === "task").map((x) => x.id));
  const all = o.tasks.filter((t) => (who ? t.assignee === who : t.assignee !== "owner" || !inToday.has(t.id)));
  const at = (t: Task) => (t.start > o.today ? t.start : t.due);
  const by = (...c: string[]) => all.filter((t) => c.includes(column(t, jobs)));
  const stuck = by("todo").filter((t) => t.job), review = by("review");
  const next = by("todo").filter((t) => !t.job).sort((a, b) => at(a).localeCompare(at(b)) || Number(a.id) - Number(b.id));
  const done = by("done").sort((a, b) => b.finished.localeCompare(a.finished));
  const loose = (jobs ?? []).filter((j: Job) => j.status === "running" && !routine(j) && (!who || j.agent === who) && !o.tasks.some((t) => t.job === j.id));
  const line = (t: Task) => {
    const c = column(t, jobs), j = jobOf(t), missing = c === "todo" ? lacks(t, o.tasks) : [], name = person(t.assignee).name;
    const failed = c === "todo" && Boolean(t.job);
    const below = failed ? tr(j?.status === "stopped" ? "job.youStoppedShort" : "common.couldNotFinish") : j?.status === "running" && j.now ? `${name}. ${j.now}` : missing.length ? `${name}. ${tr("plan.waitsFor", { titles: missing.map((x) => x.title).join("; ") })}` : name;
    const date = c === "done" ? t.finished || t.due : at(t);
    return (
      <motion.div key={t.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <button type="button" onClick={() => open(t.id)} className={row}><Inside face={t.assignee} title={t.title} below={below} right={failed || c === "doing" ? undefined : shortDay(date)} late={c === "todo" && t.due < o.today} failed={failed} running={j?.status === "running"} done={c === "done"} /></button>
      </motion.div>
    );
  };
  const section = (title: string, rows: React.ReactNode) => <section><h2 className="mb-1 text-lg font-semibold tracking-tight">{title}</h2><AnimatePresence initial={false} mode="popLayout">{rows}</AnimatePresence></section>;
  const now = [...by("doing"), ...stuck], visible = everything ? next : next.slice(0, SHOWN);
  return (
    <div className="w-full max-w-3xl space-y-9 py-6">
      {now.length + loose.length > 0 && section(tr("plan.now"), [...now.map(line), ...loose.map((j) => <Link key={j.id} href={`/t/${j.id}`} className={row}><Inside face={j.agent} title={humanRequest(j.request)} below={[person(j.agent).name, j.now].filter(Boolean).join(". ")} running /></Link>)])}
      {review.length > 0 && section(tr("statuses.review"), review.map(line))}
      {section(tr("plan.next"), next.length ? visible.map(line) : <p className="py-2 text-muted-foreground">{tr("plan.noTasks")}</p>)}
      {visible.length < next.length && <button type="button" onClick={() => setEverything(true)} className="touch-target relative -mt-6 block text-muted-foreground outline-none hover:text-foreground focus-visible:underline">{tr("common.showMore", { n: next.length - visible.length })}</button>}
      {done.length > 0 && <details><summary className="touch-target relative w-fit cursor-pointer rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{tr("plan.finished", { n: done.length })}</summary><div className="mt-2">{done.slice(0, 30).map(line)}</div></details>}
    </div>
  );
}
