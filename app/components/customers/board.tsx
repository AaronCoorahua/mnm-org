"use client";
import { DndContext, DragOverlay, useDraggable } from "@dnd-kit/core";
import { useState } from "react";
import { grabbable, fall, Column, dragged, cardBox, useDragSensors } from "@/components/common/column";
import { neglect, sortRows } from "@/lib/customers";
import { shortDay, stage } from "@/lib/phrases";
import type { Customer, Org } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Dot, type move } from "./stage";
import { tr } from "@/lib/i18n";

function Body({ a, org: o }: { a: Customer; org: Org }) {
  const bad = neglect(a, o.activity, o.today);
  return (
    <>
      <p className="font-semibold">{a.company}</p>
      {a.next_step && <p className="mt-1 line-clamp-3 text-sm text-pretty text-muted-foreground">{a.next_step}</p>}
      {(bad || a.next_date) && <p className={cn("mt-2 text-sm", bad || a.next_date <= o.today ? "font-medium text-brand-text" : "text-muted-foreground")}>{bad ?? shortDay(a.next_date)}</p>}
    </>
  );
}

function CardBox({ a, org, open }: { a: Customer; org: Org; open: (a: Customer) => void }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: a.id });
  return <button ref={setNodeRef} type="button" {...listeners} {...attributes} aria-roledescription={tr("common.draggable")} onClick={() => open(a)} className={cn(cardBox, grabbable, isDragging && "opacity-35")}><Body a={a} org={org} /></button>;
}

/** Customers by stage. They are dragged from one to another. */
export function Board({ org: o, happens, open, onMove }: { org: Org; happens: (a: Customer) => boolean; open: (a: Customer) => void; onMove: typeof move }) {
  const [dragging, setDragging] = useState<string>();
  const sensors = useDragSensors();
  const rows = sortRows(o, "date").filter(happens), carried = o.customers.find((a) => a.id === dragging);
  const stages = o.stages.filter((e) => e !== "do_not_contact" || o.customers.some((a) => a.stage === e));
  return (
    <DndContext id="customers" sensors={sensors} onDragStart={(e) => setDragging(String(e.active.id))} onDragCancel={() => setDragging(undefined)} onDragEnd={({ over }) => { setDragging(undefined); if (carried && over) onMove(carried, String(over.id)); }}>
      <div className="-mx-4 flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto px-4 py-5 lg:-mx-8 lg:snap-none lg:px-8">
        {stages.map((e) => {
          const ownLessons = rows.filter((a) => a.stage === e);
          return <Column key={e} id={e} text={<span className="flex items-center gap-2"><Dot from={e} />{stage(e)}</span>} account={ownLessons.length} className="lg:w-60">{ownLessons.map((a) => <CardBox key={a.id} a={a} org={o} open={open} />)}</Column>;
        })}
      </div>
      <DragOverlay dropAnimation={fall}>{carried && <div className={cn(cardBox, dragged)}><Body a={carried} org={o} /></div>}</DragOverlay>
    </DndContext>
  );
}
