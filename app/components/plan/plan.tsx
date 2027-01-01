"use client";
import { ChevronDown, Plus } from "lucide-react";
import { toast } from "sonner";
import { Face } from "@/components/common/face";
import { Bar, Loading } from "@/components/common/skeleton";
import { Panel } from "@/components/common/panel";
import { Tabs } from "@/components/common/tabs";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PEOPLE, person } from "@/lib/agents";
import { startTasks, useJobs, useOrg } from "@/lib/api";
import { useAddress } from "@/lib/address";
import { myDay } from "@/lib/today";
import { Draft } from "@/components/drafts/draft";
import { Calendar } from "./calendar";
import { Content } from "./content";
import { TaskCard } from "./task-card";
import { Pace, PaceLoading } from "./pace";
import { Board } from "./board";
import { tr } from "@/lib/i18n";

/** Puts them to work. Their row or column already shows they started: only warn if one could not. */
export async function start(ids: string[]) {
  try {
    const r = await startTasks(ids);
    if (r.notice) toast(tr("plan.started", { n: r.started.length }), { description: r.notice });
  } catch (e) { toast.error((e as Error).message); }
}

const frame = "flex min-h-[calc(100dvh-6rem)] flex-col px-4 pt-6 md:min-h-[calc(100dvh-2.5rem)] lg:px-8 lg:pt-9";
export const PlanLoading = () => (
  <div className={frame}>
    <Loading>
      <span className="flex h-8 items-center"><Bar className="h-5 w-full max-w-md" /></span>
      <span className="mt-1 flex h-[45px] max-w-[70ch] flex-col justify-center gap-2.5"><Bar className="h-3" /><Bar className="h-3 w-1/3" /></span>
      <PaceLoading className="mt-6 max-w-3xl" />
      <span className="mt-5 flex h-[45px] items-center gap-6 border-b"><Bar className="w-14" /><Bar className="w-20" /><Bar className="w-20" /></span>
      <span className="flex gap-3 overflow-hidden py-5">{[4, 1, 3, 3].map((n, i) => <span key={i} className="w-[82vw] shrink-0 space-y-2 rounded-3xl bg-muted/50 p-2 sm:w-72 lg:w-auto lg:flex-1"><span className="flex h-11 items-center px-3"><Bar className="w-24" /></span>{Array.from({ length: n }, (_, j) => <span key={j} className="block h-[114px] rounded-2xl border bg-background" />)}</span>)}</span>
    </Loading>
  </div>
);

export function Plan() {
  const { data, error } = useOrg();
  const { data: jobs } = useJobs();
  const [p, put] = useAddress();
  const wanted = p.get("view"), view = wanted === "calendar" || wanted === "content" ? wanted : "board";
  const openId = p.get("task");
  const who = PEOPLE.find((x) => x === p.get("who"));
  if (!data) return error ? <p role="alert" className="py-24 text-center text-muted-foreground">{error.message}</p> : <PlanLoading />;
  const tasks = data.tasks.filter((t) => !who || t.assignee === who);
  const selected = data.tasks.find((t) => t.id === openId);
  const draft = data.drafts.find((b) => b.file === p.get("draft"));
  const leave = () => put({ task: undefined, draft: undefined });
  const [goal, ...rest] = data.goal.split(". ");

  return (
    <div className={frame}>
      <h1 className="text-2xl font-semibold tracking-tight text-balance">{goal.replace(/\.$/, "") || tr("nav.plan")}</h1>
      {rest.length > 0 && <p className="mt-1 max-w-[70ch] text-muted-foreground">{rest.join(". ")}</p>}
      <Pace data={data.pace} className="mt-6 max-w-3xl" />
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 sm:border-b">
        <Tabs id="plan" current={view} onChange={(v) => put({ view: v === "board" ? undefined : v, piece: undefined })} options={[{ id: "board", text: tr("customers.board") }, { id: "calendar", text: tr("plan.calendar") }, { id: "content", text: tr("plan.content") }]} className="flex-1 max-sm:basis-full max-sm:border-b" />
        {view !== "content" && <div className="flex flex-1 items-center justify-between gap-2 sm:flex-none sm:pb-2">
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={tr("common.changeWho", { who: who ? person(who).name : tr("common.everyone") })} className="touch-target relative flex h-9 items-center gap-1.5 rounded-full px-3 max-sm:-ml-3 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">{who ? <><Face id={who} px={20} />{person(who).name}</> : tr("common.all")}<ChevronDown className="size-4 text-muted-foreground" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-xl">
              <DropdownMenuItem onClick={() => put({ who: undefined })}>{tr("common.all")}</DropdownMenuItem>
              {PEOPLE.map((x) => <DropdownMenuItem key={x} onClick={() => put({ who: x })}><Face id={x} px={22} />{person(x).name}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" className="h-9 rounded-full px-4" aria-label={tr("plan.addTask")} onClick={() => put({ task: "new" })}><Plus />{tr("plan.task")}</Button>
        </div>}
      </div>
      {view === "content" ? <Content org={data} openId={p.get("piece") ?? undefined} open={(id) => put({ piece: id })} /> : view === "board" ? <Board tasks={tasks} allTasks={data.tasks} today={data.today} agenda={data.agenda} who={who} drafts={data.drafts} content={data.content} open={(id) => put({ task: id })} openDraft={(file) => put({ draft: file })} /> : <Calendar tasks={tasks} allTasks={data.tasks} today={data.today} open={(id) => put({ task: id })} />}
      <Panel isOpen={Boolean(draft || selected) || openId === "new"} onClose={leave} contentKey={draft?.file ?? openId ?? undefined}>
        {draft ? <Draft key={`${draft.file}${draft.date}`} draft={draft} sent={false} from={myDay(data, jobs).review.find((r) => r.draft === draft)} onLeave={leave} />
          : (selected || openId === "new") && <TaskCard key={openId} task={selected} allTasks={data.tasks} today={data.today} onLeave={leave} />}
      </Panel>
    </div>
  );
}
