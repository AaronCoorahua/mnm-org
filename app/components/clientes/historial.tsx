"use client";
import { X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Cara } from "@/components/comun/cara";
import { Cuadro } from "@/components/comun/cuadro";
import { Button } from "@/components/ui/button";
import { persona } from "@/lib/agentes";
import { escribirCliente } from "@/lib/api";
import { dia, etapa, LEERA } from "@/lib/frases";
import type { Actividad } from "@/lib/tipos";
import { cn } from "@/lib/utils";

const TIPOS: { id: Actividad["tipo"]; texto: string }[] = [{ id: "nota", texto: "Nota" }, { id: "respuesta", texto: "Respondieron" }, { id: "llamada", texto: "Llamada" }, { id: "reunion", texto: "Reunión" }, { id: "mensaje", texto: "Mensaje" }];
const NOMBRE: Record<Actividad["tipo"], string> = { nota: "Nota", correo: "Correo enviado", mensaje: "Mensaje", respuesta: "Respondieron", llamada: "Llamada", reunion: "Reunión", etapa: "" };
const fallo = (e: Error) => void toast.error(e.message);

function Hecho({ x }: { x: Actividad }) {
  const [de, a] = x.tipo === "etapa" ? x.que.split(" > ") : [];
  const anotar = () => escribirCliente({ accion: "anota", id: x.cliente, datos: { que: x.que, tipo: x.tipo, fecha: x.fecha } });
  const quitar = () => escribirCliente({ accion: "borra", id: x.id }).then(() => toast("Quitado del historial", { action: { label: "Deshacer", onClick: () => void anotar().catch(fallo) } }), fallo);
  return (
    <li className="group/h flex gap-3 py-2.5">
      <Cara id={x.quien} tam={28} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <p className="break-words whitespace-pre-line">{a ? <>Pasó de {etapa(de).toLowerCase()} a <span className="font-medium">{etapa(a).toLowerCase()}</span></> : x.que}</p>
        <p className="text-sm text-muted-foreground">{[NOMBRE[x.tipo], x.quien === "direccion" ? (x.tipo === "etapa" ? "Tú" : "tú") : persona(x.quien).nombre, dia(x.fecha).toLowerCase()].filter(Boolean).join(", ")}</p>
      </div>
      {x.quien === "direccion" && x.tipo !== "etapa" && <button type="button" onClick={() => void quitar()} aria-label="Quitar del historial" title="Quitar" className="toque relative grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground opacity-0 outline-none group-hover/h:opacity-100 hover:bg-muted focus-visible:opacity-100 pointer-coarse:opacity-100"><X className="size-4" /></button>}
    </li>
  );
}

/** Todo lo que ha pasado con un cliente, y dónde anotar lo que acaba de pasar. */
export function Historial({ cliente, hechos }: { cliente: string; hechos: Actividad[] }) {
  const [que, setQue] = useState("");
  const [tipo, setTipo] = useState<Actividad["tipo"]>("nota");
  const [guarda, setGuarda] = useState(false);
  const [oyendo, setOyendo] = useState(false);
  const anotar = async () => {
    if (!que.trim() || guarda || oyendo) return;
    setGuarda(true);
    try { const r = await escribirCliente({ accion: "anota", id: cliente, datos: { que: que.trim(), tipo } }); if (r.leera) toast("Anotado", { description: LEERA }); setQue(""); setTipo("nota"); } catch (e) { fallo(e as Error); } finally { setGuarda(false); }
  };
  return (
    <section>
      <h3 className="mb-2 font-semibold">Historial</h3>
      <form onSubmit={(e) => { e.preventDefault(); void anotar(); }} className={cn("rounded-3xl border py-1 pr-1 pl-4 transition-colors focus-within:border-foreground/30", que && "pb-3")}>
        <Cuadro suelto nombre="Anota qué pasó" pista="Anota qué pasó" valor={que} poner={setQue} desactivado={guarda} alCambiarVoz={setOyendo} alEnviar={() => void anotar()} />
        {que && (
          <div className="mt-2 -ml-2 flex flex-wrap items-center gap-1 pr-2">
            {TIPOS.map((t) => <button key={t.id} type="button" aria-pressed={t.id === tipo} onClick={() => setTipo(t.id)} className={cn("toque relative h-8 rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", t.id === tipo ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted")}>{t.texto}</button>)}
            <Button type="submit" size="sm" disabled={guarda || oyendo || !que.trim()} className="ml-auto rounded-full px-4">Anotar</Button>
          </div>
        )}
      </form>
      <ul className="mt-2">{hechos.map((x) => <Hecho key={x.id} x={x} />)}</ul>
      {!hechos.length && <p className="py-2 text-muted-foreground">Todavía nada. Lo que envíes y lo que hagan los agentes se anota solo.</p>}
    </section>
  );
}
