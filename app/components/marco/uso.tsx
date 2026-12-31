"use client";
import Link from "next/link";
import { useOrg, useUso } from "@/lib/api";
import { esMotor } from "@/lib/motores";
import { juntos, porciento } from "@/lib/uso";
import { cn } from "@/lib/utils";

export function Medidor({ pct, className }: { pct: number; className?: string }) {
  return <span aria-hidden className={cn("block h-1.5 overflow-hidden rounded-full bg-border", className)}>{pct > 0 && <span className="block h-full min-w-1 rounded-full bg-foreground transition-[width] duration-500 ease-suave" style={{ width: `${Math.min(100, pct)}%` }} />}</span>;
}

/** Cuánto del plan de Claude gastaron los agentes, siempre a la vista. Al tocarlo se ve cuánto fue de cada uno. */
export function UsoDelPlan() {
  const org = useOrg().data, medido = useUso().data?.uso;
  const uso = org && Object.values(org.modelos).every(esMotor) ? null : medido; // Si nadie trabaja con Claude, no hay plan que medir.
  const filas = uso ? [{ largo: "5 horas", corto: "5 h", pct: juntos(uso.cinco) }, { largo: "Semana", corto: "Sem", pct: juntos(uso.semana) }] : [];
  return (
    <Link href="/equipo?ver=uso" aria-label={uso ? `Tus agentes gastaron ${porciento(filas[0].pct)} de tu plan de 5 horas y ${porciento(filas[1].pct)} del de la semana` : "Lo que gastan tus agentes"}
      className={cn("grid gap-3 rounded-xl px-1 py-3 text-xs outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring max-md:hidden md:mt-auto xl:px-3 xl:text-sm", !uso && "invisible")}>
      <span className="hidden font-medium xl:block">Gasto de tus agentes</span>
      {filas.map(({ largo, corto, pct }) => (
        <span key={largo} className="grid gap-1.5">
          <span className="flex justify-between gap-1 tabular-nums"><span className="text-muted-foreground"><span className="xl:hidden">{corto}</span><span className="hidden xl:inline">{largo}</span></span><span className="font-medium">{porciento(pct)}</span></span>
          <Medidor pct={pct} />
        </span>
      ))}
    </Link>
  );
}
