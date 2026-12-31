"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Face } from "@/components/common/face";
import { person } from "@/lib/agents";
import { writeTask, useJobs } from "@/lib/api";
import { day, shortDay } from "@/lib/phrases";
import { column, weekdayOf, between, range, addDays } from "@/lib/plan";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr, dateText } from "@/lib/i18n";

const DAY = 38, ROW = 52, HEAD = 60;
type Hand = { id: string; mode: "move" | "end"; x: number; days: number };

/** Each task is a bar across its days. Drag the bar to move it and its right edge to stretch it. */
export function Calendar({ tasks, allTasks, today, open }: { tasks: Task[]; allTasks: Task[]; today: string; open: (id: string) => void }) {
  const { data: jobs } = useJobs();
  const [hand, setHand] = useState<Hand>();
  const moved = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const days = useMemo(() => range(allTasks, today), [allTasks, today]);
  const rows = useMemo(() => [...tasks].sort((a, b) => a.start.localeCompare(b.start) || a.due.localeCompare(b.due) || Number(a.id) - Number(b.id)), [tasks]);
  const widthPx = days.length * DAY;

  // On opening, today is in view with a couple of days before it.
  useEffect(() => { box.current?.scrollTo({ left: Math.max(0, (between(days[0], today) - 1) * DAY) }); }, [days, today]);

  const dates = (t: Task) => {
    if (hand?.id !== t.id) return { start: t.start, due: t.due };
    return hand.mode === "move" ? { start: addDays(t.start, hand.days), due: addDays(t.due, hand.days) } : { start: t.start, due: addDays(t.due, Math.max(hand.days, -between(t.start, t.due))) };
  };
  const save = (t: Task, f: { start: string; due: string }) => { if (f.start !== t.start || f.due !== t.due) void writeTask({ action: "set", id: t.id, data: f }).catch((e: Error) => toast.error(e.message)); };
  const bar = (t: Task) => { const f = dates(t); return { x: between(days[0], f.start) * DAY + 3, w: (between(f.start, f.due) + 1) * DAY - 6 }; };

  if (!rows.length) return <p className="py-24 text-center text-muted-foreground">{tr("plan.noTasks")}</p>;
  return (
    <div ref={box} className="my-5 overflow-auto rounded-3xl border">
      <div className="relative w-max min-w-full [--name-width:9.5rem] sm:[--name-width:19rem]">
        <div className="sticky top-0 z-20 flex bg-background" style={{ height: HEAD }}>
          <div className="sticky left-0 z-10 w-[var(--name-width)] shrink-0 border-r border-b bg-background" />
          <div className="relative flex border-b" style={{ width: widthPx }}>
            {days.map((d, i) => (
              <div key={d} className="relative flex shrink-0 flex-col items-center justify-end pb-2 text-xs text-muted-foreground" style={{ width: DAY }}>
                {(i === 0 || d.endsWith("-01")) && <span className="absolute top-2 left-2 text-sm font-semibold whitespace-nowrap text-foreground first-letter:uppercase">{dateText(d, { month: "long" })}</span>}
                <span className={cn("grid size-6 place-items-center rounded-full tabular-nums", d === today && "bg-primary font-semibold text-primary-foreground", weekdayOf(d) > 4 && d !== today && "opacity-50")}><span className="sr-only">{day(d)}</span><span aria-hidden>{Number(d.slice(8))}</span></span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div aria-hidden className="pointer-events-none absolute inset-y-0" style={{ left: "var(--name-width)", width: widthPx }}>
            {days.map((d, i) => weekdayOf(d) > 4 && <span key={d} className="absolute inset-y-0 bg-muted/60" style={{ left: i * DAY, width: DAY }} />)}
            <span className="absolute inset-y-0 w-px bg-primary" style={{ left: between(days[0], today) * DAY + DAY / 2 }} />
            <svg className="absolute inset-0" width={widthPx} height={rows.length * ROW}>
              {rows.flatMap((t, i) => t.depends_on.split(",").flatMap((id) => {
                const j = rows.findIndex((x) => x.id === id);
                if (j < 0) return [];
                const a = bar(rows[j]), b = bar(t), x1 = a.x + a.w, y1 = j * ROW + ROW / 2, x2 = b.x, y2 = i * ROW + ROW / 2, s = y2 > y1 ? 1 : -1;
                // It leaves from the right and enters from the left; if the next one starts earlier, it goes around between the two rows.
                const pathTo = x2 - x1 > 16 ? `M${x1} ${y1}H${x2 - 14}q6 0 6 ${6 * s}V${y2 - 6 * s}q0 ${6 * s} 6 ${6 * s}H${x2}` : `M${x1} ${y1}h6q6 0 6 ${6 * s}V${y2 - 26 * s}H${x2 - 8}q-6 0 -6 ${6 * s}V${y2 - 6 * s}q0 ${6 * s} 6 ${6 * s}H${x2}`;
                return [<path key={`${id}-${t.id}`} d={pathTo} fill="none" stroke="var(--muted-foreground)" strokeOpacity={0.55} strokeWidth={1.5} strokeLinejoin="round" />];
              }))}
            </svg>
          </div>
          {rows.map((t) => {
            const col = column(t, jobs), b = bar(t), f = dates(t), color = person(t.assignee).color, late = col !== "done" && t.due < today;
            return (
              <div key={t.id} className="group flex" style={{ height: ROW }}>
                <button type="button" onClick={() => open(t.id)} className="sticky left-0 z-10 flex w-[var(--name-width)] shrink-0 items-center gap-2.5 border-r bg-background px-3 text-left outline-none group-hover:bg-muted focus-visible:bg-muted sm:px-4">
                  <Face id={t.assignee} px={28} spinning={col === "doing" && Boolean(t.job)} />
                  <span className={cn("line-clamp-2 text-sm leading-tight", col === "done" && "text-muted-foreground line-through")}>{t.title}</span>
                </button>
                <div className="relative" style={{ width: widthPx }}>
                  <button type="button" aria-label={tr("plan.barLabel", { title: t.title, start: shortDay(f.start), end: shortDay(f.due) })}
                    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); moved.current = false; setHand({ id: t.id, mode: (e.target as HTMLElement).dataset.end ? "end" : "move", x: e.clientX, days: 0 }); }}
                    onPointerMove={(e) => { if (hand?.id !== t.id) return; const n = Math.round((e.clientX - hand.x) / DAY); if (Math.abs(e.clientX - hand.x) > 4) moved.current = true; if (n !== hand.days) setHand({ ...hand, days: n }); }}
                    onPointerUp={() => { save(t, f); setHand(undefined); }} onPointerCancel={() => setHand(undefined)}
                    onClick={() => { if (!moved.current) open(t.id); }}
                    onKeyDown={(e) => { const n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (n) { e.preventDefault(); save(t, e.shiftKey ? { start: t.start, due: addDays(t.due, t.due === t.start && n < 0 ? 0 : n) } : { start: addDays(t.start, n), due: addDays(t.due, n) }); } }}
                    className={cn("absolute top-1/2 h-8 -translate-y-1/2 touch-none rounded-[10px] outline-none transition-[left,width,box-shadow] duration-150 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring", hand?.id === t.id ? "cursor-grabbing shadow-lg" : "cursor-grab", col === "done" && "opacity-45")}
                    style={{ left: b.x, width: b.w, background: `color-mix(in oklab, ${color} ${col === "todo" ? 34 : 78}%, var(--background))`, boxShadow: late ? "inset 0 0 0 2px var(--primary)" : undefined }}>
                    <span data-end="1" className="absolute inset-y-0 right-0 w-2.5 cursor-ew-resize" />
                  </button>
                  {hand?.id === t.id && <span className="pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-foreground px-2.5 py-1 text-xs whitespace-nowrap text-background" style={{ left: b.x + b.w + 8 }}>{f.start === f.due ? shortDay(f.start) : tr("plan.fromTo", { start: shortDay(f.start), end: shortDay(f.due) })}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
