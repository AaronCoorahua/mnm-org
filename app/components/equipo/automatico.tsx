"use client";
import { Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Cara } from "@/components/comun/cara";
import { Cargando, FilasCargando } from "@/components/comun/esqueleto";
import { Switch } from "@/components/ui/switch";
import { Ahora } from "@/components/trabajo/publicacion";
import { cambiarAutomatico, useAutomatico, useTrabajos } from "@/lib/api";
import { dia, hora, pedidoHumano } from "@/lib/frases";
import { cuandoCorre, type RutinaVista } from "@/lib/rutinas";
import type { Trabajo } from "@/lib/tipos";
import { cn } from "@/lib/utils";

const cambiar = (p: object) => cambiarAutomatico(p).catch((e: Error) => void toast.error(e.message));
const LETRAS = ["L", "M", "M", "J", "V", "S", "D"], DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const horaDe = (t: number) => new Date(t).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false });

/** En qué quedó, solo si hay algo que saber: terminar es lo normal. */
const QUEDO: Partial<Record<Trabajo["estado"], string>> = { marcha: "Trabajando", fallo: "No pudo terminar", detenido: "Se detuvo" };

function Fila({ r, activo, trabajo }: { r: RutinaVista; activo: boolean; trabajo?: Trabajo }) {
  const [edita, setEdita] = useState(false);
  const [h, setH] = useState(r.hora);
  const poner = (horario: Partial<RutinaVista>) => cambiar({ id: r.id, horario });
  const correr = () => cambiarAutomatico({ accion: "correr", id: r.id }).catch((e: Error) => void toast.error(e.message));
  const cuando = `${cuandoCorre(r.dias)} a las ${r.hora}`;
  return (
    <li className="flex gap-4 border-b py-5 last:border-0">
      <Cara id={r.agente} tam={44} gira={trabajo?.estado === "marcha"} className={cn(!r.activa && "opacity-50")} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-4"><h3 className={cn("flex-1 font-semibold", !r.activa && "text-muted-foreground")}>{r.nombre}</h3><Switch checked={r.activa} onCheckedChange={(activa) => void poner({ activa })} aria-label={r.nombre} className="mt-1" /></div>
        <p className="text-muted-foreground">{r.que}</p>
        {trabajo?.estado === "marcha" && <div className="mt-2"><Ahora trabajo={trabajo} /></div>}
        <div className="mt-2 flex items-end gap-x-4 gap-y-3 max-sm:flex-col max-sm:items-start">
          <div className="min-w-0 flex-1 text-sm">
            <button type="button" aria-expanded={edita} onClick={() => setEdita(!edita)} title="Cambiar días y hora" className="toque relative inline-flex items-center gap-1.5 text-left font-medium outline-none hover:underline focus-visible:underline">{cuando}<Pencil aria-hidden className="size-3.5 shrink-0 text-muted-foreground" /></button>
            <p className="text-muted-foreground">
            {r.ultima && (r.ultima.trabajo ? <><Link href={`/t/${r.ultima.trabajo}`} className="outline-none hover:underline focus-visible:underline">Última vez: {dia(r.ultima.cuando).toLowerCase()}, {hora(r.ultima.cuando)}</Link>. {trabajo && trabajo.estado !== "marcha" && QUEDO[trabajo.estado] && `${QUEDO[trabajo.estado]}. `}</> : `${dia(r.ultima.cuando)} no hizo falta: ${r.ultima.salto!.charAt(0).toLowerCase()}${r.ultima.salto!.slice(1)}. `)}
            {activo && r.sigue && `Próxima: ${dia(r.sigue).toLowerCase()} a las ${horaDe(r.sigue)}.`}
            </p>
          </div>
          <BotonAgente quien={r.agente} disabled={trabajo?.estado === "marcha"} onClick={() => void correr()}>Hacerlo ahora</BotonAgente>
        </div>
        {edita && (
          <div className="mt-2 flex flex-wrap items-center gap-1">
            {LETRAS.map((l, i) => { const n = i + 1, si = r.dias.includes(n); return <button key={n} type="button" aria-label={DIAS[i]} aria-pressed={si} onClick={() => void poner({ dias: si ? r.dias.filter((x) => x !== n) : [...r.dias, n] })} className={cn("toque relative size-9 rounded-full text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", si ? "bg-foreground font-medium text-background" : "bg-muted text-muted-foreground")}>{l}</button>; })}
            <input type="time" aria-label="Hora" value={h} onChange={(e) => setH(e.target.value)} onBlur={() => { if (h && h !== r.hora) void poner({ hora: h }); else setH(r.hora); }} className="ml-2 h-9 rounded-xl border bg-transparent px-3 outline-none focus:border-foreground/30" />
          </div>
        )}
      </div>
    </li>
  );
}

/** Lo que el equipo hace sin que se lo pidan, y cuándo. */
export function Automatico() {
  const { data: a, error } = useAutomatico();
  const { data: trabajos = [] } = useTrabajos();
  if (!a) return error ? <p role="alert" className="py-20 text-center text-muted-foreground">{error.message}</p> : <Cargando className="mx-auto max-w-[660px] pt-7"><span className="mb-3 block h-[90px] rounded-3xl bg-muted" /><FilasCargando filas={5} className="border-b py-8" /></Cargando>;
  const solos = trabajos.filter((t) => t.solo && dia(t.inicio) === "Hoy");
  return (
    <div className="mx-auto max-w-[660px] pt-7">
      <label className="flex items-start gap-5 rounded-3xl bg-muted p-5">
        <span className="flex-1"><span className="block text-lg font-semibold">Que trabajen solos</span><span className="block text-muted-foreground">{a.activo ? `Hoy ${a.usados === 1 ? "empezó 1 trabajo" : `empezaron ${a.usados} trabajos`}. Al llegar a ${a.tope} esperan a mañana. Nada se envía ni se publica sin ti.` : "Ahora solo trabajan cuando tú se lo pides."}</span></span>
        <Switch checked={a.activo} onCheckedChange={(activo) => void cambiar({ activo })} className="mt-1.5" />
      </label>
      {a.pausa && <p role="status" className="mt-4 text-brand-text">En pausa hasta las {horaDe(a.pausa.hasta)}. {a.pausa.porque}</p>}
      {solos.length > 0 && (
        <section className="mt-7">
          <h2 className="mb-1 text-lg font-semibold tracking-tight">Lo que empezó solo hoy</h2>
          {solos.map((t) => <Link key={t.id} href={`/t/${t.id}`} className="-mx-3 flex items-center gap-3 rounded-xl px-3 py-2.5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Cara id={t.agente} tam={32} gira={t.estado === "marcha"} /><span className="min-w-0 flex-1 truncate font-medium">{pedidoHumano(t.pedido)}</span><span className={cn("shrink-0 text-sm", t.estado === "fallo" ? "text-brand-text" : "text-muted-foreground")}>{QUEDO[t.estado] && `${QUEDO[t.estado]}, `}{hora(t.inicio)}</span></Link>)}
        </section>
      )}
      <ul className="mt-3">{a.rutinas.map((r) => <Fila key={`${r.id}${r.hora}`} r={r} activo={a.activo} trabajo={trabajos.find((t) => t.id === r.ultima?.trabajo)} />)}</ul>
      <details className="mt-8 space-y-3 border-t pt-5">
        <summary className="toque relative w-fit cursor-pointer rounded-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">Cómo se coordinan</summary>
        <p>Cuando pides algo grande, Coordinación lo parte en tareas del Plan, con responsable, fecha y qué va antes.</p>
        <p>Cuando uno termina, empieza el que sigue y recibe lo que dejó el otro. Si algo termina antes, lo siguiente se adelanta.</p>
        <p>Lo que escribes al cerrar una tarea o en un cliente lo lee Coordinación. Si pides algo, crea la tarea y la empieza quien le toca.</p>
        <p>Se detienen cuando falta algo tuyo: aprobar un texto, enviarlo o contestar una duda. Eso te espera en Hoy.</p>
      </details>
      {a.conWindows !== undefined && <label className="mt-5 flex items-start gap-5 border-t py-5">
        <span className="flex-1"><span className="block font-semibold">Abrir al prender la computadora</span><span className="block text-muted-foreground">Las rutinas corren con la app abierta. Las de cada semana que se perdieron se recuperan al abrirla.</span></span>
        <Switch checked={a.conWindows} onCheckedChange={(conWindows) => void cambiar({ conWindows })} className="mt-1" />
      </label>}
    </div>
  );
}
