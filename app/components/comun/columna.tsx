"use client";
import { KeyboardSensor, PointerSensor, TouchSensor, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { cn } from "@/lib/utils";

export const tarjeta = "block w-full rounded-2xl border bg-background p-4 text-left outline-none";
export const agarrable = "touch-manipulation transition-[box-shadow,border-color] hover:border-foreground/20 hover:shadow-[0_4px_20px_-10px_rgb(0_0_0/0.2)] focus-visible:ring-2 focus-visible:ring-ring";
export const enElAire = "rotate-2 cursor-grabbing shadow-[0_18px_44px_-14px_rgb(0_0_0/0.35)]";
export const caida = { duration: 180, easing: "cubic-bezier(0.22,1,0.36,1)" };

/** Con el mouse, el dedo o la barra espaciadora. Enter queda libre para abrir. */
export const useSensores = () => useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }), useSensor(KeyboardSensor, { keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] } }));

/** Una columna de un tablero donde se sueltan tarjetas. */
export function Columna({ id, texto, cuenta, vacio, className, children }: { id: string; texto: React.ReactNode; cuenta: number; vacio?: string; className?: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section ref={setNodeRef} className={cn("flex w-[82vw] shrink-0 snap-center flex-col rounded-3xl p-2 transition-colors sm:w-72", isOver ? "bg-muted" : "bg-muted/50", className)}>
      <h2 className="flex items-baseline gap-2 px-3 pt-2 pb-3 font-semibold">{texto}<span className="text-sm font-normal text-muted-foreground tabular-nums">{cuenta || ""}</span></h2>
      <div className="flex flex-1 flex-col gap-2">{children}{!cuenta && vacio && <p className="px-3 py-6 text-sm text-balance text-muted-foreground">{vacio}</p>}</div>
    </section>
  );
}
