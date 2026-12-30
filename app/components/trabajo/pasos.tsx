"use client";
import { BookOpen, Calculator, ChevronRight, Globe, Lightbulb, ListChecks, MessageCircle, PencilLine, Search, UsersRound, Wrench, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Cara } from "@/components/comun/cara";
import { Texto } from "@/components/comun/texto";
import { useVisor } from "@/components/comun/visor";
import { agente } from "@/lib/agentes";
import { agrupar, type Grupo } from "@/lib/frases";
import type { AgenteId, Paso, TipoPaso } from "@/lib/tipos";
import { cn } from "@/lib/utils";

const ICONOS: Record<TipoPaso, LucideIcon> = { leyo: BookOpen, busco: Search, internet: Globe, abrio: Globe, escribio: PencilLine, anoto: ListChecks, reviso: Calculator, penso: Lightbulb, dijo: MessageCircle, pidio: UsersRound, otro: Wrench };

function Detalle({ paso: p }: { paso: Paso }) {
  const { abrir, hallar } = useVisor();
  if (p.detalle?.startsWith("http")) return <a href={p.detalle} target="_blank" rel="noreferrer" className="block truncate hover:text-foreground hover:underline">{p.detalle.replace(/^https?:\/\/(www\.)?/, "")}</a>;
  if (p.ruta && hallar(p.ruta)) return <button type="button" onClick={() => abrir(p.ruta!)} className="block max-w-full truncate text-left hover:text-foreground hover:underline">{p.ruta}</button>;
  return <p className="whitespace-pre-wrap break-words">{p.detalle ?? p.ruta ?? p.texto}</p>;
}

function Linea({ grupo: g }: { grupo: Grupo }) {
  const [abierto, setAbierto] = useState(false);
  const p = g.pasos[0];
  const Icono = ICONOS[p.tipo];
  if (p.tipo === "dijo") return <li className="py-2 text-foreground"><Texto>{p.texto}</Texto></li>;
  if (p.tipo === "penso") return (
    <li className="flex gap-3 py-1.5"><Icono className="mt-1 size-4 shrink-0" />
      <button type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)} className={cn("min-w-0 text-left whitespace-pre-line break-words italic hover:text-foreground", !abierto && "line-clamp-2")}>{p.detalle!.replace(/\*\*/g, "")}</button>
    </li>
  );
  const plegable = g.pasos.length > 1 || Boolean(p.detalle || p.ruta);
  return (
    <li className="py-1.5">
      <button type="button" disabled={!plegable} aria-expanded={plegable ? abierto : undefined} onClick={() => setAbierto(!abierto)} className="toque relative flex max-w-full items-center gap-3 text-left outline-none enabled:hover:text-foreground focus-visible:underline disabled:cursor-default">
        <Icono className="size-4 shrink-0" /><span className="truncate">{g.texto}</span>
        {g.pasos.some((x) => x.fallo) && <span className="shrink-0 text-sm opacity-70">{g.pasos.length > 1 ? "uno no salió" : "no salió, probó de otra forma"}</span>}
        {plegable && <ChevronRight className={cn("size-3.5 shrink-0 transition-transform duration-200", abierto && "rotate-90")} />}
      </button>
      <AnimatePresence initial={false}>
        {abierto && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden"><div className="space-y-1 pt-2 pl-7 text-sm">{g.pasos.map((x) => <Detalle key={x.id} paso={x} />)}</div></motion.div>}
      </AnimatePresence>
    </li>
  );
}

const Lista = ({ pasos }: { pasos: Paso[] }) => (
  <ol>{agrupar(pasos).map((g) => <motion.div key={g.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}><Linea grupo={g} /></motion.div>)}</ol>
);

/** Lo que hizo un agente que ayudó: su cara, por dónde va y, si se abre, todos sus pasos. */
function Ayudante({ id, pasos }: { id: AgenteId; pasos: Paso[] }) {
  const [abierto, setAbierto] = useState(false);
  const ultimo = pasos.filter((p) => p.tipo !== "penso" && p.tipo !== "dijo").at(-1);
  return (
    <div className="py-1.5">
      <button type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)} className="flex w-full items-center gap-3 text-left outline-none hover:text-foreground focus-visible:underline">
        <Cara id={id} tam={28} className="-ml-1.5" /><span className="font-medium text-foreground">{agente(id).nombre}</span>
        <span className="min-w-0 truncate">{ultimo?.texto ?? "Pensando"}</span><ChevronRight className={cn("size-3.5 shrink-0 transition-transform duration-200", abierto && "rotate-90")} />
      </button>
      <AnimatePresence initial={false}>
        {abierto && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden"><div className="mt-1 pl-7"><Lista pasos={pasos} /></div></motion.div>}
      </AnimatePresence>
    </div>
  );
}

/** Lo que fue haciendo, en frases. Quienes ayudaron van en su propio bloque, donde empezaron, aunque trabajaran a la vez. */
export function Pasos({ pasos, de }: { pasos: Paso[]; de: AgenteId }) {
  const tramos: { quien: AgenteId; pasos: Paso[] }[] = [];
  const conAyuda = pasos.some((p) => p.agente !== de);
  for (const p of pasos) {
    // Pedir ayuda y el bloque de quien ayuda dicen lo mismo.
    if (conAyuda && p.tipo === "pidio") continue;
    const suyo = p.agente === de ? (tramos.at(-1)?.quien === de ? tramos.at(-1) : undefined) : tramos.find((t) => t.quien === p.agente);
    if (suyo) suyo.pasos.push(p);
    else tramos.push({ quien: p.agente, pasos: [p] });
  }
  return <div className="text-muted-foreground">{tramos.map((t) => (t.quien === de ? <Lista key={t.pasos[0].id} pasos={t.pasos} /> : <Ayudante key={t.quien} id={t.quien} pasos={t.pasos} />))}</div>;
}
