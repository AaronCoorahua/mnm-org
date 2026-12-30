"use client";
import { DndContext, DragOverlay, useDraggable, type DragEndEvent } from "@dnd-kit/core";
import { Lock } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Cara } from "@/components/comun/cara";
import { agarrable, caida, Columna, enElAire, tarjeta, useSensores } from "@/components/comun/columna";
import { persona } from "@/lib/agentes";
import { escribirTarea, useTrabajos } from "@/lib/api";
import { diaCorto, quienSigue } from "@/lib/frases";
import { COLUMNAS, columna, leFalta } from "@/lib/plan";
import type { EstadoTarea, Tarea, Trabajo } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { empezar } from "./plan";

type Props = { tareas: Tarea[]; todas: Tarea[]; hoy: string; abrir: (id: string) => void };

function Cuerpo({ t, todas, hoy, trabajo, col }: { t: Tarea; todas: Tarea[]; hoy: string; trabajo?: Trabajo; col: EstadoTarea }) {
  const falta = leFalta(t, todas);
  const tarde = col !== "hecho" && t.fin < hoy;
  return (
    <>
      <p className={cn("font-medium text-pretty", col === "hecho" && "text-muted-foreground")}>{t.tarea}</p>
      {trabajo?.estado === "marcha" && <p className="mt-1 truncate text-sm text-muted-foreground">{trabajo.ahora}</p>}
      {col === "por_hacer" && (trabajo?.estado === "fallo" || trabajo?.estado === "detenido") && <p className="mt-1 text-sm text-brand-text">{trabajo.estado === "fallo" ? "No pudo terminar" : "La detuviste"}</p>}
      <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
        <Cara id={t.para} tam={24} gira={trabajo?.estado === "marcha"} />
        <span className="flex-1 truncate">{persona(t.para).nombre}</span>
        {col === "por_hacer" && falta.length > 0 && <span title={`Espera a: ${falta.map((x) => x.tarea).join("; ")}`}><Lock className="size-3.5" aria-label="Espera a otra tarea" /></span>}
        <span className={cn("shrink-0", tarde && "font-medium text-brand-text")}>{diaCorto(col === "hecho" ? t.terminada || t.fin : t.fin)}</span>
      </div>
    </>
  );
}

function Tarjeta({ t, abrir, ...p }: { t: Tarea; todas: Tarea[]; hoy: string; trabajo?: Trabajo; col: EstadoTarea; abrir: (id: string) => void }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: t.id });
  return (
    <motion.div layout="position" layoutId={`tarea-${t.id}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button ref={setNodeRef} type="button" {...listeners} {...attributes} aria-roledescription="tarjeta que se puede mover" onClick={() => abrir(t.id)} className={cn(tarjeta, agarrable, isDragging && "opacity-35")}><Cuerpo t={t} {...p} /></button>
    </motion.div>
  );
}

const VACIO: Record<EstadoTarea, string> = { por_hacer: "Nada pendiente.", en_marcha: "Arrastra aquí una tarea y su agente empieza.", por_revisar: "Aquí cae lo que terminan.", hecho: "Lo que des por bueno." };

/** Las tareas por estado. Arrastrar una de un agente a “En marcha” lo pone a trabajar. */
export function Tablero({ tareas, todas, hoy, abrir }: Props) {
  const { data: trabajos } = useTrabajos();
  const [arrastra, setArrastra] = useState<string>();
  const [todo, setTodo] = useState(false);
  const sensores = useSensores();
  const de = (t: Tarea) => trabajos?.find((x) => x.id === t.trabajo);
  const llevada = todas.find((t) => t.id === arrastra);

  function soltar({ active, over }: DragEndEvent) {
    setArrastra(undefined);
    const t = todas.find((x) => x.id === active.id), a = over?.id as EstadoTarea | undefined;
    if (!t || !a || a === columna(t, trabajos)) return;
    if (a === "en_marcha" && t.para !== "direccion") {
      const falta = leFalta(t, todas);
      if (falta.length) return void toast.error(`Primero falta: ${falta[0].tarea}`, { action: { label: "Empezar igual", onClick: () => void empezar([t.id]) } });
      return void empezar([t.id]);
    }
    if (de(t)?.estado === "marcha") return void toast.error("Todavía está trabajando en eso. Detenlo primero.");
    void escribirTarea({ accion: "cambia", id: t.id, datos: { estado: a, ...(a === "por_hacer" ? { trabajo: "" } : {}) } }).then((r) => { if (r.sigue?.length) toast("Hecho", { description: quienSigue(r.sigue) }); }).catch((e: Error) => toast.error(e.message));
  }

  return (
    <DndContext id="tablero" sensors={sensores} onDragStart={(e) => setArrastra(String(e.active.id))} onDragCancel={() => setArrastra(undefined)} onDragEnd={soltar}>
      <div className="sin-barra -mx-4 flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto px-4 py-5 lg:mx-0 lg:snap-none lg:px-0">
        {COLUMNAS.map((c) => {
          const suyas = tareas.filter((t) => columna(t, trabajos) === c.id).sort((a, b) => (c.id === "hecho" ? b.terminada.localeCompare(a.terminada) : a.fin.localeCompare(b.fin) || a.inicio.localeCompare(b.inicio)));
          const visibles = todo ? suyas : suyas.slice(0, c.id === "hecho" ? 8 : 30);
          return (
            <Columna key={c.id} id={c.id} texto={c.texto} cuenta={suyas.length} vacio={VACIO[c.id]} className="lg:w-auto lg:min-w-0 lg:flex-1">
              <AnimatePresence initial={false} mode="popLayout">{visibles.map((t) => <Tarjeta key={t.id} t={t} todas={todas} hoy={hoy} trabajo={de(t)} col={c.id} abrir={abrir} />)}</AnimatePresence>
              {visibles.length < suyas.length && <button type="button" onClick={() => setTodo(true)} className="rounded-xl py-3 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">Ver {suyas.length - visibles.length} más</button>}
            </Columna>
          );
        })}
      </div>
      <DragOverlay dropAnimation={caida}>{llevada && <div className={cn(tarjeta, enElAire)}><Cuerpo t={llevada} todas={todas} hoy={hoy} trabajo={de(llevada)} col={columna(llevada, trabajos)} /></div>}</DragOverlay>
    </DndContext>
  );
}
