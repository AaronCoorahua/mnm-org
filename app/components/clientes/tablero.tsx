"use client";
import { DndContext, DragOverlay, useDraggable } from "@dnd-kit/core";
import { useState } from "react";
import { agarrable, caida, Columna, enElAire, tarjeta, useSensores } from "@/components/comun/columna";
import { descuido, ordenar } from "@/lib/clientes";
import { diaCorto, etapa } from "@/lib/frases";
import type { Cliente, Org } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { Punto, type mover } from "./etapa";

function Cuerpo({ a, org: o }: { a: Cliente; org: Org }) {
  const mal = descuido(a, o.actividad, o.hoy);
  return (
    <>
      <p className="font-semibold">{a.empresa}</p>
      {a.proximo_paso && <p className="mt-1 line-clamp-3 text-sm text-pretty text-muted-foreground">{a.proximo_paso}</p>}
      {(mal || a.fecha_proximo) && <p className={cn("mt-2 text-sm", mal || a.fecha_proximo <= o.hoy ? "font-medium text-brand-text" : "text-muted-foreground")}>{mal ?? diaCorto(a.fecha_proximo)}</p>}
    </>
  );
}

function Tarjeta({ a, org, abrir }: { a: Cliente; org: Org; abrir: (a: Cliente) => void }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: a.id });
  return <button ref={setNodeRef} type="button" {...listeners} {...attributes} aria-roledescription="tarjeta que se puede mover" onClick={() => abrir(a)} className={cn(tarjeta, agarrable, isDragging && "opacity-35")}><Cuerpo a={a} org={org} /></button>;
}

/** Los clientes por etapa. Se arrastran de una a otra. */
export function Tablero({ org: o, pasa, abrir, alMover }: { org: Org; pasa: (a: Cliente) => boolean; abrir: (a: Cliente) => void; alMover: typeof mover }) {
  const [arrastra, setArrastra] = useState<string>();
  const sensores = useSensores();
  const filas = ordenar(o, "fecha").filter(pasa), llevada = o.embudo.find((a) => a.id === arrastra);
  const etapas = o.etapas.filter((e) => e !== "no_contactar" || o.embudo.some((a) => a.etapa === e));
  return (
    <DndContext id="clientes" sensors={sensores} onDragStart={(e) => setArrastra(String(e.active.id))} onDragCancel={() => setArrastra(undefined)} onDragEnd={({ over }) => { setArrastra(undefined); if (llevada && over) alMover(llevada, String(over.id)); }}>
      <div className="-mx-4 flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto px-4 py-5 lg:-mx-8 lg:snap-none lg:px-8">
        {etapas.map((e) => {
          const suyas = filas.filter((a) => a.etapa === e);
          return <Columna key={e} id={e} texto={<span className="flex items-center gap-2"><Punto de={e} />{etapa(e)}</span>} cuenta={suyas.length} className="lg:w-60">{suyas.map((a) => <Tarjeta key={a.id} a={a} org={o} abrir={abrir} />)}</Columna>;
        })}
      </div>
      <DragOverlay dropAnimation={caida}>{llevada && <div className={cn(tarjeta, enElAire)}><Cuerpo a={llevada} org={o} /></div>}</DragOverlay>
    </DndContext>
  );
}
