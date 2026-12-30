"use client";
import { motion } from "motion/react";
import { Cara } from "@/components/comun/cara";
import { ACUERDOS, PERSONAS, persona } from "@/lib/agentes";
import type { Pase, Persona } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** Coordinación al centro, tú arriba y los demás alrededor. En tanto por ciento del cuadro. */
export const LUGAR: Record<Persona, [number, number]> = { direccion: [50, 11], manu: [50, 50], ventas: [83, 24], growth: [92, 58], video: [75, 87], producto: [25, 87], editor: [50, 90], operaciones: [8, 58], finanzas: [17, 24] };
const W = 1000, H = 760;

/** Una curva de uno a otro, separada de la que vuelve, que se corta antes de tapar las caras. */
function curva(de: Persona, a: Persona) {
  const [x1, y1, x2, y2] = [LUGAR[de][0] * W, LUGAR[de][1] * H, LUGAR[a][0] * W, LUGAR[a][1] * H].map((v) => v / 100);
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, c = l * (dx === 0 && l > H / 2 ? 0.46 : 0.13); // De arriba abajo rodea a Coordinación en vez de pasarle por encima.
  const mx = (x1 + x2) / 2 + nx * c, my = (y1 + y2) / 2 + ny * c;
  const hacia = (x: number, y: number, r: number) => { const d = Math.hypot(mx - x, my - y); return [x + ((mx - x) / d) * r, y + ((my - y) / d) * r]; };
  const [sx, sy] = hacia(x1, y1, 58), [ex, ey] = hacia(x2, y2, 66);
  return `M${sx.toFixed(1)} ${sy.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

type Props = { pases: Pase[]; ocupados: Set<Persona>; estado: (p: Persona) => string; elegido?: Persona; elegir: (p?: Persona) => void };

/** Quién le pasa cosas a quién. Línea entera: ya pasó. Punteada: es lo acordado y todavía no ocurre; solo se ve al elegir a alguien. */
export function Mapa({ pases, ocupados, estado, elegido, elegir }: Props) {
  const hechos = new Map(pases.map((p) => [`${p.de}>${p.a}`, p]));
  const lineas = [...new Set([...ACUERDOS.map((x) => `${x.de}>${x.a}`), ...hechos.keys()])].map((k) => { const [de, a] = k.split(">") as [Persona, Persona]; return { k, de, a, hecho: hechos.has(k) }; });
  return (
    <div className="relative mx-auto aspect-[1000/760] w-full max-w-[860px] select-none lg:max-w-[clamp(480px,calc((100dvh-250px)*1.31),860px)] max-sm:aspect-[4/5]" onClick={() => elegir(undefined)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
        <defs>
          {PERSONAS.map((p) => <marker key={p} id={`punta-${p}`} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 6.5 4 1 7" fill="none" stroke={persona(p).color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></marker>)}
        </defs>
        {lineas.map(({ k, de, a, hecho }, i) => {
          const suya = elegido && (de === elegido || a === elegido);
          const d = curva(de, a);
          return (
            <g key={k} className="transition-opacity duration-300" opacity={elegido ? (suya ? 1 : 0.07) : hecho ? 0.75 : 0}>
              <motion.path d={d} fill="none" stroke={persona(de).color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeDasharray={hecho ? undefined : "2 7"} markerEnd={`url(#punta-${de})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.02 }} />
              {hecho && (ocupados.has(a) || suya) && <circle r="5" fill={persona(de).color} className="motion-reduce:hidden"><animateMotion dur="2.2s" repeatCount="indefinite" path={d} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1" /></circle>}
            </g>
          );
        })}
      </svg>
      {PERSONAS.map((p, i) => {
        const cerca = !elegido || p === elegido || lineas.some((l) => (l.de === elegido && l.a === p) || (l.a === elegido && l.de === p));
        return (
          <motion.button key={p} type="button" aria-pressed={p === elegido} onClick={(e) => { e.stopPropagation(); elegir(p === elegido ? undefined : p); }}
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: cerca ? 1 : 0.3, scale: 1 }} transition={{ delay: i * 0.03, duration: 0.3 }}
            className="group absolute flex w-24 -translate-x-1/2 -translate-y-9 flex-col items-center rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-36 sm:-translate-y-10" style={{ left: `${LUGAR[p][0]}%`, top: `${LUGAR[p][1]}%` }}>
            <span className={cn("rounded-full bg-background transition-transform duration-200 ease-suave group-hover:scale-105", p === elegido && "ring-2 ring-foreground ring-offset-2 ring-offset-background")}><Cara id={p} tam={72} anillo gira={ocupados.has(p)} className="max-sm:size-14!" /></span>
            <span className="mt-1.5 bg-background/80 px-1 text-sm font-semibold">{persona(p).nombre}</span>
            <span className={cn("line-clamp-2 max-w-full bg-background/80 px-1 text-xs text-balance", ocupados.has(p) ? "font-medium" : "text-muted-foreground max-sm:hidden")}>{estado(p)}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
