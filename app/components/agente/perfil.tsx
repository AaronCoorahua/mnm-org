"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Cara } from "@/components/comun/cara";
import { Barra, Cargando, TextoCargando } from "@/components/comun/esqueleto";
import { Pestanas } from "@/components/comun/pestanas";
import { Texto } from "@/components/comun/texto";
import { useVisor } from "@/components/comun/visor";
import { Muro } from "@/components/trabajo/muro";
import { Redactor } from "@/components/trabajo/redactor";
import { Button } from "@/components/ui/button";
import { agente } from "@/lib/agentes";
import { cambiarLeccion, pedir, refrescar, useAgente, useOrg, useTrabajos } from "@/lib/api";
import { useDireccion } from "@/lib/direccion";
import { dia, nombreArchivo } from "@/lib/frases";
import type { AgenteDetalle, AgenteId } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { Modelo } from "./modelo";

/** Las que trae se actualizan con la app y no se tocan; lo de tu empresa se suma. */
function Instrucciones({ id, base, propias }: { id: AgenteId; base: string; propias: string }) {
  const [editando, setEditando] = useState(false);
  const [nuevo, setNuevo] = useState(propias);
  const guardar = () => pedir(`/api/agentes/${id}`, "PUT", { propias: nuevo }).then(() => refrescar("/api/agentes")).then(() => { setEditando(false); }, (e: Error) => toast.error(e.message));
  if (!editando) return (
    <div className="space-y-10 py-6">
      <section>
        {propias && <><h2 className="mb-3 text-lg font-semibold tracking-tight">De tu empresa</h2><Texto>{propias}</Texto></>}
        <Button size="lg" variant="outline" className={cn("rounded-full px-5", propias && "mt-5")} onClick={() => { setNuevo(propias); setEditando(true); }}>{propias ? "Cambiar" : "Agregar algo de tu empresa"}</Button>
      </section>
      <Aprendido id={id} />
      <section><h2 className="mb-3 text-lg font-semibold tracking-tight">Cómo trabaja</h2><Texto>{base}</Texto></section>
    </div>
  );
  return (
    <div className="space-y-4 py-6">
      <textarea autoFocus value={nuevo} onChange={(e) => setNuevo(e.target.value)} aria-label="De tu empresa" placeholder="Por ejemplo: a los clientes grandes les escribo yo." className="field-sizing-content min-h-48 w-full resize-none rounded-2xl border bg-transparent p-4 outline-none focus:border-foreground/30" />
      <div className="sticky bottom-14 flex gap-2 bg-background py-3 md:bottom-0"><Button size="lg" disabled={nuevo.trim() === propias} className="rounded-full px-5" onClick={() => void guardar()}>Guardar</Button><Button size="lg" variant="ghost" className="rounded-full" onClick={() => setEditando(false)}>Cancelar</Button></div>
    </div>
  );
}

/** Lo que este agente anotó para trabajar mejor aquí. Lo que se quita no vuelve. */
function Aprendido({ id }: { id: AgenteId }) {
  const { data } = useOrg();
  const suyas = data?.memoria.filter((l) => l.estado === "activa" && (l.para === id || l.para === "todos")) ?? [];
  if (!suyas.length) return null;
  const fallo = (e: Error) => void toast.error(e.message);
  const quitar = (cual: string) => cambiarLeccion(id, cual, "retirada").then(() => toast("Ya no lo tendrá en cuenta", { action: { label: "Deshacer", onClick: () => void cambiarLeccion(id, cual, "activa").catch(fallo) } }), fallo);
  return (
    <section>
      <h2 className="text-lg font-semibold tracking-tight">Lo que aprendió</h2>
      <ul className="mt-1">{suyas.map((l) => (
        <li key={l.id} className="flex items-start gap-4 border-b py-3.5 last:border-0">
          <div className="min-w-0 flex-1"><p className="font-medium break-words">{l.leccion}</p><p className="text-sm break-words text-muted-foreground">{[l.porque, l.para === "todos" && "Vale para todo el equipo"].filter(Boolean).map((x) => `${String(x).replace(/\.$/, "")}.`).join(" ")}</p></div>
          <Button size="lg" variant="ghost" aria-label={`Quitar: ${l.leccion}`} className="-mt-1.5 rounded-full px-4" onClick={() => void quitar(l.id)}>Quitar</Button>
        </li>
      ))}</ul>
    </section>
  );
}

function Archivos({ archivos }: { archivos: AgenteDetalle["archivos"] }) {
  const { abrir } = useVisor();
  if (!archivos.length) return <p className="py-14 text-center text-muted-foreground">Todavía no ha guardado nada.</p>;
  return (
    <div className="py-4">{archivos.map((a) => (
      <button key={a.ruta} type="button" onClick={() => abrir(a.ruta)} className="-mx-3 flex w-[calc(100%+1.5rem)] items-baseline gap-4 rounded-xl px-3 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><span className="flex-1 truncate font-medium">{nombreArchivo(a.ruta)}</span><span className="shrink-0 text-sm text-muted-foreground">{a.fecha ? dia(a.fecha) : "Al día"}</span></button>
    ))}</div>
  );
}

const marco = "mx-auto max-w-[640px] px-4 pt-8 lg:pt-12";
export const PerfilCargando = () => (
  <div className={marco}>
    <Cargando>
      <span className="mb-8 flex items-center gap-5 sm:gap-7"><span className="size-28 shrink-0 rounded-full bg-muted" /><span className="flex-1 space-y-4"><Barra className="h-5 w-32" /><Barra className="w-4/5" /></span></span>
      <span className="block h-[58px] rounded-3xl border" />
    </Cargando>
  </div>
);

export function Perfil({ id }: { id: AgenteId }) {
  const a = agente(id);
  const { data, error } = useAgente(id);
  const { data: trabajos } = useTrabajos();
  const [p, poner] = useDireccion();
  const pedida = p.get("ver"), ver = pedida === "instrucciones" || pedida === "archivos" ? pedida : "trabajo";
  const ocupado = trabajos?.some((t) => t.estado === "marcha" && t.equipo.includes(id));
  return (
    <div className={marco}>
      <header className="mb-8 flex items-center gap-5 sm:gap-7">
        <motion.span initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><Cara id={id} tam={112} anillo gira={ocupado} /></motion.span>
        <div><h1 className="text-2xl font-semibold tracking-tight">{a.nombre}</h1><p className="mt-1 text-balance text-muted-foreground">{a.frase}</p><Modelo id={id} /></div>
      </header>
      <Redactor agente={id} />
      <Pestanas id="perfil" valor={ver} alCambiar={(v) => poner({ ver: v === "trabajo" ? undefined : v })} opciones={[{ id: "trabajo", texto: "Lo que ha hecho" }, { id: "instrucciones", texto: "Instrucciones" }, { id: "archivos", texto: "Archivos" }]} className="mt-8 border-b" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={ver} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          {ver === "trabajo" ? <Muro de={id} /> : !data ? (error ? <p role="alert" className="py-14 text-center text-muted-foreground">{error.message}</p> : <TextoCargando className="py-8" />) : ver === "instrucciones" ? <Instrucciones id={id} base={data.base} propias={data.propias} /> : <Archivos archivos={data.archivos} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
