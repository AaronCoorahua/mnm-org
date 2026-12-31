"use client";
import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Filtros o pestañas con una línea que se desliza a la elegida. */
export function Pestanas<T extends string>({ id, valor, opciones, alCambiar, className }: { id: string; valor: T; opciones: { id: T; texto: string }[]; alCambiar: (v: T) => void; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  // En un celular no entran todas: la elegida se ve entera.
  useEffect(() => {
    const c = caja.current, e = c?.querySelector<HTMLElement>("[aria-selected=true]");
    if (!c || !e || c.scrollWidth <= c.clientWidth) return;
    const { left, right } = e.getBoundingClientRect(), marco = c.getBoundingClientRect();
    if (left < marco.left) c.scrollLeft -= marco.left - left + 24; else if (right > marco.right) c.scrollLeft += right - marco.right + 24;
  }, [valor]);
  return (
    <div ref={caja} role="tablist" className={cn("flex gap-6", className)}>
      {opciones.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={o.id === valor} onClick={() => alCambiar(o.id)}
          className={cn("relative h-11 whitespace-nowrap rounded-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", o.id === valor ? "font-semibold" : "text-muted-foreground hover:text-foreground")}>
          {o.texto}
          {o.id === valor && <motion.span layoutId={id} className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground" />}
        </button>
      ))}
    </div>
  );
}
