"use client";
import { Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AgentButton } from "@/components/common/agent-button";
import { Face } from "@/components/common/face";
import { Loading, RowsLoading } from "@/components/common/skeleton";
import { Switch } from "@/components/ui/switch";
import { Now } from "@/components/job/post";
import { changeAutomatic, useAutomatic, useJobs } from "@/lib/api";
import { day, clock, humanRequest, daysAway, dayInside } from "@/lib/phrases";
import { whenItRuns, type RoutineView } from "@/lib/routines";
import type { Job } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr, timeText, weekdays } from "@/lib/i18n";

const change = (p: object) => changeAutomatic(p).catch((e: Error) => void toast.error(e.message));

/** How it ended, only if there is something to know: finishing is the normal thing. */
const endedAs = (s: Job["status"]) => (s === "done" ? "" : tr(`automatic.ended.${s}`));

function Row({ r, active, job }: { r: RoutineView; active: boolean; job?: Job }) {
  const [editing, setEditing] = useState(false);
  const [h, setH] = useState(r.clock);
  const put = (schedule: Partial<RoutineView>) => change({ id: r.id, schedule });
  const run = () => changeAutomatic({ action: "run", id: r.id }).catch((e: Error) => void toast.error(e.message));
  const when = tr("automatic.daysAt", { days: whenItRuns(r.days), time: timeText(r.clock) });
  return (
    <li className="flex gap-4 border-b py-5 last:border-0">
      <Face id={r.agent} px={44} spinning={job?.status === "running"} className={cn(!r.enabled && "opacity-50")} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-4"><h3 className={cn("flex-1 font-semibold", !r.enabled && "text-muted-foreground")}>{r.name}</h3><Switch checked={r.enabled} onCheckedChange={(enabled) => void put({ enabled })} aria-label={r.name} className="mt-1" /></div>
        <p className="text-muted-foreground">{r.what}</p>
        {job?.status === "running" && <div className="mt-2"><Now job={job} /></div>}
        <div className="mt-2 flex items-end gap-x-4 gap-y-3 max-sm:flex-col max-sm:items-start">
          <div className="min-w-0 flex-1 text-sm">
            <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)} title={tr("automatic.change")} className="touch-target relative inline-flex items-center gap-1.5 text-left font-medium outline-none hover:underline focus-visible:underline">{when}<Pencil aria-hidden className="size-3.5 shrink-0 text-muted-foreground" /></button>
            <p className="text-muted-foreground">
            {r.lastRun && (r.lastRun.job ? <><Link href={`/t/${r.lastRun.job}`} className="outline-none hover:underline focus-visible:underline">{tr("automatic.lastTime", { day: dayInside(r.lastRun.when), time: clock(r.lastRun.when) })}</Link>. {job && job.status !== "running" && job.status !== "done" && `${endedAs(job.status)}. `}</> : `${tr("automatic.notNeeded", { day: day(r.lastRun.when), why: r.lastRun.skipped!.charAt(0).toLowerCase() + r.lastRun.skipped!.slice(1) })} `)}
            {active && r.next && tr("automatic.next", { day: dayInside(r.next), time: timeText(r.next) })}
            </p>
          </div>
          <AgentButton who={r.agent} disabled={job?.status === "running"} onClick={() => void run()}>{tr("automatic.runNow")}</AgentButton>
        </div>
        {editing && (
          <div className="mt-2 flex flex-wrap items-center gap-1">
            {weekdays("narrow").map((l, i) => { const n = i + 1, yes = r.days.includes(n); return <button key={n} type="button" aria-label={weekdays("long")[i]} aria-pressed={yes} onClick={() => void put({ days: yes ? r.days.filter((x) => x !== n) : [...r.days, n] })} className={cn("touch-target relative size-9 rounded-full text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", yes ? "bg-foreground font-medium text-background" : "bg-muted text-muted-foreground")}>{l}</button>; })}
            <input type="time" aria-label={tr("automatic.time")} value={h} onChange={(e) => setH(e.target.value)} onBlur={() => { if (h && h !== r.clock) void put({ clock: h }); else setH(r.clock); }} className="ml-2 h-9 rounded-xl border bg-transparent px-3 outline-none focus:border-foreground/30" />
          </div>
        )}
      </div>
    </li>
  );
}

/** What the team does without being asked, and when. */
export function Automatic() {
  const { data: a, error } = useAutomatic();
  const { data: jobs = [] } = useJobs();
  if (!a) return error ? <p role="alert" className="py-20 text-center text-muted-foreground">{error.message}</p> : <Loading className="mx-auto max-w-[660px] pt-7"><span className="mb-3 block h-[90px] rounded-3xl bg-muted" /><RowsLoading rows={5} className="border-b py-8" /></Loading>;
  const unattendedRuns = jobs.filter((t) => t.unattended && daysAway(t.start) === 0);
  return (
    <div className="mx-auto max-w-[660px] pt-7">
      <label className="flex items-start gap-5 rounded-3xl bg-muted p-5">
        <span className="flex-1"><span className="block text-lg font-semibold">{tr("automatic.letThem")}</span><span className="block text-muted-foreground">{a.active ? tr("automatic.on", { n: a.used, cap: a.cap }) : tr("automatic.off")}</span></span>
        <Switch checked={a.active} onCheckedChange={(active) => void change({ active })} className="mt-1.5" />
      </label>
      {a.hold && <p role="status" className="mt-4 text-brand-text">{tr("automatic.hold", { time: timeText(a.hold.until), why: a.hold.why })}</p>}
      {unattendedRuns.length > 0 && (
        <section className="mt-7">
          <h2 className="mb-1 text-lg font-semibold tracking-tight">{tr("automatic.startedToday")}</h2>
          {unattendedRuns.map((t) => <Link key={t.id} href={`/t/${t.id}`} className="-mx-3 flex items-center gap-3 rounded-xl px-3 py-2.5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Face id={t.agent} px={32} spinning={t.status === "running"} /><span className="min-w-0 flex-1 truncate font-medium">{humanRequest(t.request)}</span><span className={cn("shrink-0 text-sm", t.status === "failed" ? "text-brand-text" : "text-muted-foreground")}>{t.status !== "done" && `${endedAs(t.status)}, `}{clock(t.start)}</span></Link>)}
        </section>
      )}
      <ul className="mt-3">{a.routines.map((r) => <Row key={`${r.id}${r.clock}`} r={r} active={a.active} job={jobs.find((t) => t.id === r.lastRun?.job)} />)}</ul>
      <details className="mt-8 space-y-3 border-t pt-5">
        <summary className="touch-target relative w-fit cursor-pointer rounded-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">{tr("automatic.howTheyCoordinate")}</summary>
        <p>{tr("automatic.how1")}</p>
        <p>{tr("automatic.how2")}</p>
        <p>{tr("automatic.how3")}</p>
        <p>{tr("automatic.how4")}</p>
      </details>
      {a.withWindows !== undefined && <label className="mt-5 flex items-start gap-5 border-t py-5">
        <span className="flex-1"><span className="block font-semibold">{tr("automatic.openOnStart")}</span><span className="block text-muted-foreground">{tr("automatic.openOnStartHint")}</span></span>
        <Switch checked={a.withWindows} onCheckedChange={(withWindows) => void change({ withWindows })} className="mt-1" />
      </label>}
    </div>
  );
}
