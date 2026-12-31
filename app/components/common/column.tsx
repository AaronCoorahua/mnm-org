"use client";
import { KeyboardSensor, PointerSensor, TouchSensor, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { cn } from "@/lib/utils";

export const cardBox = "block w-full rounded-2xl border bg-background p-4 text-left outline-none";
export const grabbable = "touch-manipulation transition-[box-shadow,border-color] hover:border-foreground/20 hover:shadow-[0_4px_20px_-10px_rgb(0_0_0/0.2)] focus-visible:ring-2 focus-visible:ring-ring";
export const dragged = "rotate-2 cursor-grabbing shadow-[0_18px_44px_-14px_rgb(0_0_0/0.35)]";
export const fall = { duration: 180, easing: "cubic-bezier(0.22,1,0.36,1)" };

/** With the mouse, a finger or the space bar. Enter is left free for opening. */
export const useDragSensors = () => useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }), useSensor(KeyboardSensor, { keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] } }));

/** A board column where cards are dropped. */
export function Column({ id, text, account, empty, className, children }: { id: string; text: React.ReactNode; account: number; empty?: string; className?: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section ref={setNodeRef} className={cn("flex w-[82vw] shrink-0 snap-center flex-col rounded-3xl p-2 transition-colors sm:w-72", isOver ? "bg-muted" : "bg-muted/50", className)}>
      <h2 className="flex items-baseline gap-2 px-3 pt-2 pb-3 font-semibold">{text}<span className="text-sm font-normal text-muted-foreground tabular-nums">{account || ""}</span></h2>
      <div className="flex flex-1 flex-col gap-2">{children}{!account && empty && <p className="px-3 py-6 text-sm text-balance text-muted-foreground">{empty}</p>}</div>
    </section>
  );
}
