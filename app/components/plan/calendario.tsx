"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Cara } from "@/components/comun/cara";
import { persona } from "@/lib/agentes";
import { escribirTarea, useTrabajos } from "@/lib/api";
import { dia, diaCorto } from "@/lib/frases";
import { columna, diaSemana, entre, rango, sumar } from "@/lib/plan";
import type { Tarea } from "@/lib/tipos";
import { cn } from "@/lib/utils";

const DIA = 38, FILA = 52, CABEZA = 60;
type Mano = { id: string; modo: "mover" | "fin"; x: number; dias: number };

/** Cada tarea es una barra en sus días. La barra se arrastra para moverla y su borde derecho, para alargarla. */
export function Calendario({ tareas, todas, hoy, abrir }: { tareas: Tarea[]; todas: Tarea[]; hoy: string; abrir: (id: string) => void }) {
  const { data: trabajos } = useTrabajos();
  const [mano, setMano] = useState<Mano>();
  const movio = useRef(false);
  const caja = useRef<HTMLDivElement>(null);
  const dias = useMemo(() => rango(todas, hoy), [todas, hoy]);
  const filas = useMemo(() => [...tareas].sort((a, b) => a.inicio.localeCompare(b.inicio) || a.fin.localeCompare(b.fin) || Number(a.id) - Number(b.id)), [tareas]);
  const ancho = dias.length * DIA;

  // Al abrir, hoy queda a la vista con un par de días antes.
  useEffect(() => { caja.current?.scrollTo({ left: Math.max(0, (entre(dias[0], hoy) - 1) * DIA) }); }, [dias, hoy]);

  const fechas = (t: Tarea) => {
    if (mano?.id !== t.id) return { inicio: t.inicio, fin: t.fin };
    return mano.modo === "mover" ? { inicio: sumar(t.inicio, mano.dias), fin: sumar(t.fin, mano.dias) } : { inicio: t.inicio, fin: sumar(t.fin, Math.max(mano.dias, -entre(t.inicio, t.fin))) };
  };
  const guardar = (t: Tarea, f: { inicio: string; fin: string }) => { if (f.inicio !== t.inicio || f.fin !== t.fin) void escribirTarea({ accion: "cambia", id: t.id, datos: f }).catch((e: Error) => toast.error(e.message)); };
  const barra = (t: Tarea) => { const f = fechas(t); return { x: entre(dias[0], f.inicio) * DIA + 3, w: (entre(f.inicio, f.fin) + 1) * DIA - 6 }; };

  if (!filas.length) return <p className="py-24 text-center text-muted-foreground">No hay tareas aquí todavía.</p>;
  return (
    <div ref={caja} className="my-5 overflow-auto rounded-3xl border">
      <div className="relative w-max min-w-full [--nombre:9.5rem] sm:[--nombre:19rem]">
        <div className="sticky top-0 z-20 flex bg-background" style={{ height: CABEZA }}>
          <div className="sticky left-0 z-10 w-[var(--nombre)] shrink-0 border-r border-b bg-background" />
          <div className="relative flex border-b" style={{ width: ancho }}>
            {dias.map((d, i) => (
              <div key={d} className="relative flex shrink-0 flex-col items-center justify-end pb-2 text-xs text-muted-foreground" style={{ width: DIA }}>
                {(i === 0 || d.endsWith("-01")) && <span className="absolute top-2 left-2 text-sm font-semibold whitespace-nowrap text-foreground first-letter:uppercase">{new Date(`${d}T00:00:00`).toLocaleDateString("es-PE", { month: "long" })}</span>}
                <span className={cn("grid size-6 place-items-center rounded-full tabular-nums", d === hoy && "bg-primary font-semibold text-primary-foreground", diaSemana(d) > 4 && d !== hoy && "opacity-50")}><span className="sr-only">{dia(d)}</span><span aria-hidden>{Number(d.slice(8))}</span></span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div aria-hidden className="pointer-events-none absolute inset-y-0" style={{ left: "var(--nombre)", width: ancho }}>
            {dias.map((d, i) => diaSemana(d) > 4 && <span key={d} className="absolute inset-y-0 bg-muted/60" style={{ left: i * DIA, width: DIA }} />)}
            <span className="absolute inset-y-0 w-px bg-primary" style={{ left: entre(dias[0], hoy) * DIA + DIA / 2 }} />
            <svg className="absolute inset-0" width={ancho} height={filas.length * FILA}>
              {filas.flatMap((t, i) => t.despues_de.split(",").flatMap((id) => {
                const j = filas.findIndex((x) => x.id === id);
                if (j < 0) return [];
                const a = barra(filas[j]), b = barra(t), x1 = a.x + a.w, y1 = j * FILA + FILA / 2, x2 = b.x, y2 = i * FILA + FILA / 2, s = y2 > y1 ? 1 : -1;
                // Sale por la derecha y entra por la izquierda; si la siguiente empieza antes, da la vuelta entre las dos filas.
                const camino = x2 - x1 > 16 ? `M${x1} ${y1}H${x2 - 14}q6 0 6 ${6 * s}V${y2 - 6 * s}q0 ${6 * s} 6 ${6 * s}H${x2}` : `M${x1} ${y1}h6q6 0 6 ${6 * s}V${y2 - 26 * s}H${x2 - 8}q-6 0 -6 ${6 * s}V${y2 - 6 * s}q0 ${6 * s} 6 ${6 * s}H${x2}`;
                return [<path key={`${id}-${t.id}`} d={camino} fill="none" stroke="var(--muted-foreground)" strokeOpacity={0.55} strokeWidth={1.5} strokeLinejoin="round" />];
              }))}
            </svg>
          </div>
          {filas.map((t) => {
            const col = columna(t, trabajos), b = barra(t), f = fechas(t), color = persona(t.para).color, tarde = col !== "hecho" && t.fin < hoy;
            return (
              <div key={t.id} className="group flex" style={{ height: FILA }}>
                <button type="button" onClick={() => abrir(t.id)} className="sticky left-0 z-10 flex w-[var(--nombre)] shrink-0 items-center gap-2.5 border-r bg-background px-3 text-left outline-none group-hover:bg-muted focus-visible:bg-muted sm:px-4">
                  <Cara id={t.para} tam={28} gira={col === "en_marcha" && Boolean(t.trabajo)} />
                  <span className={cn("line-clamp-2 text-sm leading-tight", col === "hecho" && "text-muted-foreground line-through")}>{t.tarea}</span>
                </button>
                <div className="relative" style={{ width: ancho }}>
                  <button type="button" aria-label={`${t.tarea}, de ${diaCorto(f.inicio)} a ${diaCorto(f.fin)}. Con las flechas la mueves.`}
                    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); movio.current = false; setMano({ id: t.id, modo: (e.target as HTMLElement).dataset.fin ? "fin" : "mover", x: e.clientX, dias: 0 }); }}
                    onPointerMove={(e) => { if (mano?.id !== t.id) return; const n = Math.round((e.clientX - mano.x) / DIA); if (Math.abs(e.clientX - mano.x) > 4) movio.current = true; if (n !== mano.dias) setMano({ ...mano, dias: n }); }}
                    onPointerUp={() => { guardar(t, f); setMano(undefined); }} onPointerCancel={() => setMano(undefined)}
                    onClick={() => { if (!movio.current) abrir(t.id); }}
                    onKeyDown={(e) => { const n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (n) { e.preventDefault(); guardar(t, e.shiftKey ? { inicio: t.inicio, fin: sumar(t.fin, t.fin === t.inicio && n < 0 ? 0 : n) } : { inicio: sumar(t.inicio, n), fin: sumar(t.fin, n) }); } }}
                    className={cn("absolute top-1/2 h-8 -translate-y-1/2 touch-none rounded-[10px] outline-none transition-[left,width,box-shadow] duration-150 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring", mano?.id === t.id ? "cursor-grabbing shadow-lg" : "cursor-grab", col === "hecho" && "opacity-45")}
                    style={{ left: b.x, width: b.w, background: `color-mix(in oklab, ${color} ${col === "por_hacer" ? 34 : 78}%, var(--background))`, boxShadow: tarde ? "inset 0 0 0 2px var(--primary)" : undefined }}>
                    <span data-fin="1" className="absolute inset-y-0 right-0 w-2.5 cursor-ew-resize" />
                  </button>
                  {mano?.id === t.id && <span className="pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-foreground px-2.5 py-1 text-xs whitespace-nowrap text-background" style={{ left: b.x + b.w + 8 }}>{f.inicio === f.fin ? diaCorto(f.inicio) : `${diaCorto(f.inicio)} a ${diaCorto(f.fin)}`}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
