"use client";
import { motion } from "motion/react";
import { Face } from "@/components/common/face";
import { AGREEMENTS, PEOPLE, person } from "@/lib/agents";
import type { Handover, Person } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Coordination in the middle, you on top and the rest around. In percent of the frame. */
export const PLACE: Record<Person, [number, number]> = { owner: [50, 11], coordinator: [50, 50], sales: [83, 24], growth: [92, 58], video: [75, 87], product: [25, 87], operations: [8, 58], finance: [17, 24] };
const W = 1000, H = 760;

/** A curve from one to another, apart from the one coming back, that stops before covering the faces. */
function curve(from: Person, to: Person) {
  const [x1, y1, x2, y2] = [PLACE[from][0] * W, PLACE[from][1] * H, PLACE[to][0] * W, PLACE[to][1] * H].map((v) => v / 100);
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, c = l * (dx === 0 && l > H / 2 ? 0.46 : 0.13); // From top to bottom it goes around Coordination instead of over it.
  const mx = (x1 + x2) / 2 + nx * c, my = (y1 + y2) / 2 + ny * c;
  const toward = (x: number, y: number, r: number) => { const d = Math.hypot(mx - x, my - y); return [x + ((mx - x) / d) * r, y + ((my - y) / d) * r]; };
  const [sx, sy] = toward(x1, y1, 58), [ex, ey] = toward(x2, y2, 66);
  return `M${sx.toFixed(1)} ${sy.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

type Props = { handovers: Handover[]; working: Set<Person>; status: (p: Person) => string; chosen?: Person; choose: (p?: Person) => void };

/** Who hands things to whom. Solid line: it already happened. Dotted: agreed but not yet; only shown when someone is chosen. */
export function MapView({ handovers, working, status, chosen, choose }: Props) {
  const entries = new Map(handovers.map((p) => [`${p.from}>${p.to}`, p]));
  const lines = [...new Set([...AGREEMENTS.map((x) => `${x.from}>${x.to}`), ...entries.keys()])].map((k) => { const [from, a] = k.split(">") as [Person, Person]; return { k, from, a, done: entries.has(k) }; });
  return (
    <div className="relative mx-auto aspect-[1000/760] w-full max-w-[860px] select-none lg:max-w-[clamp(480px,calc((100dvh-250px)*1.31),860px)] max-sm:aspect-[4/5]" onClick={() => choose(undefined)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
        <defs>
          {PEOPLE.map((p) => <marker key={p} id={`punta-${p}`} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 6.5 4 1 7" fill="none" stroke={person(p).color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></marker>)}
        </defs>
        {lines.map(({ k, from, a, done }, i) => {
          const activityOf = chosen && (from === chosen || a === chosen);
          const d = curve(from, a);
          return (
            <g key={k} className="transition-opacity duration-300" opacity={chosen ? (activityOf ? 1 : 0.07) : done ? 0.75 : 0}>
              <motion.path d={d} fill="none" stroke={person(from).color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeDasharray={done ? undefined : "2 7"} markerEnd={`url(#punta-${from})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.02 }} />
              {done && (working.has(a) || activityOf) && <circle r="5" fill={person(from).color} className="motion-reduce:hidden"><animateMotion dur="2.2s" repeatCount="indefinite" path={d} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1" /></circle>}
            </g>
          );
        })}
      </svg>
      {PEOPLE.map((p, i) => {
        const nearby = !chosen || p === chosen || lines.some((l) => (l.from === chosen && l.a === p) || (l.a === chosen && l.from === p));
        return (
          <motion.button key={p} type="button" aria-pressed={p === chosen} onClick={(e) => { e.stopPropagation(); choose(p === chosen ? undefined : p); }}
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: nearby ? 1 : 0.3, scale: 1 }} transition={{ delay: i * 0.03, duration: 0.3 }}
            className="group absolute flex w-24 -translate-x-1/2 -translate-y-9 flex-col items-center rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-36 sm:-translate-y-10" style={{ left: `${PLACE[p][0]}%`, top: `${PLACE[p][1]}%` }}>
            <span className={cn("rounded-full bg-background transition-transform duration-200 ease-smooth group-hover:scale-105", p === chosen && "ring-2 ring-foreground ring-offset-2 ring-offset-background")}><Face id={p} px={72} ring spinning={working.has(p)} className="max-sm:size-14!" /></span>
            <span className="mt-1.5 bg-background/80 px-1 text-sm font-semibold">{person(p).name}</span>
            <span className={cn("line-clamp-2 max-w-full bg-background/80 px-1 text-xs text-balance", working.has(p) ? "font-medium" : "text-muted-foreground max-sm:hidden")}>{status(p)}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
