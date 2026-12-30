"use client";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Filtros o pestañas con una línea que se desliza a la elegida. */
export function Pestanas<T extends string>({ id, valor, opciones, alCambiar, className }: { id: string; valor: T; opciones: { id: T; texto: string }[]; alCambiar: (v: T) => void; className?: string }) {
  return (
    <div role="tablist" className={cn("flex gap-6", className)}>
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
