"use client";
import { DndContext, DragOverlay, useDraggable, type DragEndEvent } from "@dnd-kit/core";
import { Lock } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Face } from "@/components/common/face";
import { grabbable, fall, Column, dragged, cardBox, useDragSensors } from "@/components/common/column";
import { person } from "@/lib/agents";
import { writeTask, useJobs } from "@/lib/api";
import { shortDay, whoIsNext } from "@/lib/phrases";
import { COLUMNS, column, lacks } from "@/lib/plan";
import { nameOf } from "@/lib/content";
import type { AgendaItem, Draft, Person, Piece, TaskStatus, Task, Job } from "@/lib/types";
import { cn } from "@/lib/utils";
import { start } from "./plan";
import { tr } from "@/lib/i18n";

type Props = { tasks: Task[]; allTasks: Task[]; today: string; /** What is up to the owner, in order: the same list as Today. */ agenda: AgendaItem[]; /** Whose: nothing is everyone. */ who?: Person; drafts: Draft[]; content: Piece[]; open: (id: string) => void; openDraft: (file: string) => void };

/** A customer's next step or a text to send, next to your tasks and in the same order as on Today. It is not dragged: it moves on when you send the text or change the customer. */
function Step({ x, today, openDraft }: { x: AgendaItem; today: string; openDraft: (file: string) => void }) {
  const inside = (
    <>
      <span className="block font-medium text-pretty">{x.title || x.company || tr("common.untitled")}</span>
      <span className="mt-1 block text-sm text-muted-foreground">{x.title && x.company}{x.title && x.company && x.file && ". "}{x.file && tr("board.draftReady")}</span>
      <span className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Face id="owner" px={24} /><span className="flex-1 truncate">{person("owner").name}</span>{x.date && <span className={cn("shrink-0", x.date < today && "font-medium text-brand-text")}>{shortDay(x.date)}</span>}</span>
    </>
  );
  const look = cn(cardBox, "transition-colors hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-ring");
  return <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{x.file ? <button type="button" onClick={() => openDraft(x.file)} className={look}>{inside}</button> : <Link href={`/customers?customer=${encodeURIComponent(x.company)}`} className={look}>{inside}</Link>}</motion.div>;
}

function Body({ t, allTasks, today, job, col, left }: { t: Task; allTasks: Task[]; today: string; job?: Job; col: TaskStatus; left?: string }) {
  const missing = lacks(t, allTasks);
  const late = col !== "done" && t.due < today;
  return (
    <>
      <p className={cn("font-medium text-pretty", col === "done" && "text-muted-foreground")}>{t.title}</p>
      {job?.status === "running" && <p className="mt-1 truncate text-sm text-muted-foreground">{job.now}</p>}
      {col === "todo" && (job?.status === "failed" || job?.status === "stopped") && <p className="mt-1 text-sm text-brand-text">{job.status === "failed" ? tr("common.couldNotFinish") : tr("board.youStopped")}</p>}
      {left && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{tr("board.left", { what: left })}</p>}
      <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
        <Face id={t.assignee} px={24} spinning={job?.status === "running"} />
        <span className="flex-1 truncate">{person(t.assignee).name}</span>
        {col === "todo" && missing.length > 0 && <span title={tr("plan.waitsFor", { titles: missing.map((x) => x.title).join("; ") })}><Lock className="size-3.5" aria-label={tr("board.waitsForAnother")} /></span>}
        <span className={cn("shrink-0", late && "font-medium text-brand-text")}>{shortDay(col === "done" ? t.finished || t.due : t.due)}</span>
      </div>
    </>
  );
}

function CardBox({ t, open, ...p }: { t: Task; allTasks: Task[]; today: string; job?: Job; col: TaskStatus; left?: string; open: (id: string) => void }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: t.id });
  return (
    <motion.div layout="position" layoutId={`task-${t.id}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button ref={setNodeRef} type="button" {...listeners} {...attributes} aria-roledescription={tr("common.draggable")} onClick={() => open(t.id)} className={cn(cardBox, grabbable, isDragging && "opacity-35")}><Body t={t} {...p} /></button>
    </motion.div>
  );
}

const EMPTY: Record<TaskStatus, string> = { get todo() { return tr("board.empty.todo"); }, get doing() { return tr("board.empty.doing"); }, get review() { return tr("board.empty.review"); }, get done() { return tr("board.empty.done"); } };

/** Tasks by status. Dragging an agent's task to “In progress” puts it to work. */
export function Board({ tasks, allTasks, today, agenda, who, drafts, content, open, openDraft }: Props) {
  const { data: jobs } = useJobs();
  const [dragging, setDragging] = useState<string>();
  const [everything, setEverything] = useState(false);
  const sensors = useDragSensors();
  const from = (t: Task) => jobs?.find((x) => x.id === t.job);
  const left = (t: Task) => drafts.filter((b) => from(t)?.files.includes(`drafts/${b.file}`)).map((b) => nameOf(b, content) ?? b.file).join("; ") || undefined;
  // What an agent left is already on its card, under what is to review.
  const inReview = new Set(allTasks.filter((t) => column(t, jobs) === "review").flatMap((t) => from(t)?.files.map((f) => f.replace("drafts/", "")) ?? []));
  const steps = !who || who === "owner" ? agenda.filter((x) => x.kind === "customer" || (x.kind === "draft" && !inReview.has(x.file))) : [];
  // Yours go in the order of Today's list; the agents' tasks are placed among them by their date.
  const place = (kind: AgendaItem["kind"], id: string, date: string) => { const n = agenda.findIndex((x) => x.kind === kind && x.id === id); return `${n >= 0 && agenda[n].now ? "" : date} ${String(n < 0 ? 999 : n).padStart(3, "0")}`; }; // ui: ok 10, it is a sorting key, it is not seen
  const carried = allTasks.find((t) => t.id === dragging);

  function release({ active, over }: DragEndEvent) {
    setDragging(undefined);
    const t = allTasks.find((x) => x.id === active.id), a = over?.id as TaskStatus | undefined;
    if (!t || !a || a === column(t, jobs)) return;
    if (a === "doing" && t.assignee !== "owner") {
      const missing = lacks(t, allTasks);
      if (missing.length) return void toast.error(tr("plan.firstMissing", { title: missing[0].title }), { action: { label: tr("task.startAnyway"), onClick: () => void start([t.id]) } });
      return void start([t.id]);
    }
    if (from(t)?.status === "running") return void toast.error(tr("board.stillWorking"));
    void writeTask({ action: "set", id: t.id, data: { status: a, ...(a === "todo" ? { job: "" } : {}) } }).then((r) => { if (r.next?.length) toast(tr("common.done"), { description: whoIsNext(r.next) }); }).catch((e: Error) => toast.error(e.message));
  }

  return (
    <DndContext id="board" sensors={sensors} onDragStart={(e) => setDragging(String(e.active.id))} onDragCancel={() => setDragging(undefined)} onDragEnd={release}>
      <div className="no-scrollbar -mx-4 flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto px-4 py-5 lg:mx-0 lg:snap-none lg:px-0">
        {COLUMNS.map((c) => {
          const inColumn = tasks.filter((t) => column(t, jobs) === c.id).sort((a, b) => (c.id === "done" ? b.finished.localeCompare(a.finished) : c.id === "todo" ? place("task", a.id, a.due).localeCompare(place("task", b.id, b.due)) : a.due.localeCompare(b.due) || a.start.localeCompare(b.start)));
          const visible = everything ? inColumn : inColumn.slice(0, c.id === "done" ? 8 : 30);
          return (
            <Column key={c.id} id={c.id} text={c.text} account={inColumn.length + (c.id === "todo" ? steps.length : 0)} empty={EMPTY[c.id]} className="lg:w-auto lg:min-w-0 lg:flex-1">
              <AnimatePresence initial={false} mode="popLayout">{[...visible.map((t) => ({ at: place("task", t.id, t.due), card: <CardBox key={t.id} t={t} allTasks={allTasks} today={today} job={from(t)} col={c.id} left={c.id === "review" ? left(t) : undefined} open={open} /> })), ...(c.id === "todo" ? steps.map((x) => ({ at: place(x.kind, x.id, x.date), card: <Step key={`${x.kind}-${x.id}`} x={x} today={today} openDraft={openDraft} /> })) : [])].sort((a, b) => (c.id === "todo" ? a.at.localeCompare(b.at) : 0)).map((x) => x.card)}</AnimatePresence>
              {visible.length < inColumn.length && <button type="button" onClick={() => setEverything(true)} className="rounded-xl py-3 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{tr("common.showMore", { n: inColumn.length - visible.length })}</button>}
            </Column>
          );
        })}
      </div>
      <DragOverlay dropAnimation={fall}>{carried && <div className={cn(cardBox, dragged)}><Body t={carried} allTasks={allTasks} today={today} job={from(carried)} col={column(carried, jobs)} /></div>}</DragOverlay>
    </DndContext>
  );
}
