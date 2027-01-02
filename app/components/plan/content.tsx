"use client";
import { Clapperboard, FileText, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AgentButton } from "@/components/common/agent-button";
import { Panel } from "@/components/common/panel";
import { useViewer } from "@/components/common/viewer";
import { useAsk } from "@/components/job/ask";
import { Button } from "@/components/ui/button";
import { writePiece, useJobs } from "@/lib/api";
import { progress, when, perWeek, type Progress } from "@/lib/content";
import { shortDayInside } from "@/lib/phrases";
import { weekdayOf, addDays } from "@/lib/plan";
import type { Org, Piece } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr, dateText, weekdays } from "@/lib/i18n";
import { PiecePanel, what } from "./piece";

const field = "w-full rounded-xl border bg-transparent px-3 py-2.5 outline-none focus:border-foreground/30";
const saysOf = (x: Progress, p: Piece) => (x === "to_start" ? "" : x === "ready" ? tr(p.format === "video" ? "piece.says.ready_video" : "piece.says.ready") : tr(`piece.says.${x}`));
const failure = (e: Error) => void toast.error(e.message);

function Row({ p, says, state, today, open }: { p: Piece; says: string; state?: Progress; today: string; open: () => void }) {
  const I = p.format === "video" ? Clapperboard : FileText, f = p.status === "idea" ? "" : when(p);
  return (
    <button type="button" onClick={open} className="-mx-3 flex w-[calc(100%+1.5rem)] items-start gap-4 rounded-2xl px-3 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
      {f && <span className={cn("w-9 shrink-0 text-center leading-tight", f === today && "text-brand-text")}><span className="block text-sm text-muted-foreground">{weekdays("short")[weekdayOf(f)]}</span><span className="text-lg font-semibold tabular-nums">{Number(f.slice(8))}</span></span>}
      <span className="flex min-w-0 flex-1 max-sm:flex-col sm:gap-4">
      <span className="min-w-0 flex-1">
        <span className={cn("line-clamp-2 font-medium text-pretty", p.status === "published" && "text-muted-foreground")}>{p.hook}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground"><I className="size-3.5 shrink-0" /><span className="truncate">{what(p)}{p.series && `. ${p.series}`}</span></span>
      </span>
      {says && <span className={cn("shrink-0 pt-0.5 text-sm", state === "overdue" || state === "needs_telling" || state === "no_video" || state === "no_text" ? "font-medium text-brand-text" : state === "ready" ? "font-medium" : "text-muted-foreground")}>{says}</span>}
      </span>
    </button>
  );
}

/** What will be published, week by week. Growth fills it in on Fridays; here you see it, give an idea a day and tell how it went. */
export function Content({ org: o, openId, open }: { org: Org; openId?: string; open: (id?: string) => void }) {
  const { data: jobs } = useJobs();
  const ask = useAsk();
  const viewer = useViewer();
  const [createNew, setCreateNew] = useState("");
  const weeks = perWeek(o.content, o.today), ideas = o.content.filter((p) => p.status === "idea"), selected = o.content.find((p) => p.id === openId);
  const name = (l: string, i: number) => (i === 0 ? tr("common.thisWeek") : l > o.today && i === 1 && l === addDays(weeks[0].monday, 7) ? tr("common.nextWeek") : tr("piece.week", { start: dateText(l, { day: "numeric", month: "short" }), end: dateText(addDays(l, 6), { day: "numeric", month: "short" }) }));
  const stateOf = (p: Piece) => progress(p, { tasks: o.tasks, jobs, drafts: o.drafts, files: o.files, today: o.today });
  const says = (p: Piece) => { const t = o.tasks.find((x) => x.id === p.task); return saysOf(stateOf(p), p) || (t ? tr("piece.prepared", { day: shortDayInside(t.start) }) : ""); };
  return (
    <div className="w-full max-w-3xl space-y-9 py-6">
      <div className="flex flex-wrap items-center gap-2">
        <AgentButton who="growth" onClick={() => ask({ command: "calendar" })}>{tr("content.planMore")}</AgentButton>
        {viewer.locate("growth/strategy.md") && <Button size="lg" variant="outline" className="rounded-full px-4" onClick={() => viewer.open("growth/strategy.md")}>{tr("common.seeStrategy")}</Button>}
      </div>
      {weeks.map(({ monday, pieces }, i) => (
        <section key={monday}><h2 className="mb-1 text-lg font-semibold tracking-tight">{name(monday, i)}</h2>
          {pieces.length ? pieces.map((p) => <Row key={p.id} p={p} today={o.today} says={says(p)} state={stateOf(p)} open={() => open(p.id)} />) : <p className="py-2 text-muted-foreground">{tr("content.nothing")}</p>}
        </section>
      ))}
      <section><h2 className="mb-1 text-lg font-semibold tracking-tight">{tr("content.noDay")}</h2>
        {ideas.map((p) => <Row key={p.id} p={p} today={o.today} says="" open={() => open(p.id)} />)}
        <form className="mt-2 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); void writePiece({ action: "add", data: { hook: createNew.trim() } }).then(() => setCreateNew(""), failure); }}>
          <input value={createNew} onChange={(e) => setCreateNew(e.target.value)} aria-label={tr("content.anIdea")} placeholder={tr("content.writeIdea")} className={field} />
          <Button type="submit" size="lg" variant="outline" disabled={!createNew.trim()} className="rounded-full px-4"><Plus />{tr("common.save")}</Button>
        </form>
      </section>
      <Panel isOpen={Boolean(selected)} onClose={() => open()} contentKey={openId}>{selected && <PiecePanel key={selected.id} p={selected} org={o} onLeave={() => open()} />}</Panel>
    </div>
  );
}
