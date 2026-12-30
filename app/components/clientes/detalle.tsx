"use client";
import { useState } from "react";
import useSWR from "swr";
import { tipoBorrador } from "@/components/bandeja/tipos";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Texto } from "@/components/comun/texto";
import { useVisor } from "@/components/comun/visor";
import { usePedir } from "@/components/trabajo/pedir";
import { SheetTitle } from "@/components/ui/sheet";
import { descuido, suya } from "@/lib/clientes";
import { leerArchivo } from "@/lib/api";
import type { Cliente, Org } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { cambiar, Etapa, type mover } from "./etapa";
import { Historial } from "./historial";
import { Inicial } from "./inicial";

const caja = "w-full rounded-lg border border-transparent bg-transparent px-2.5 py-2 outline-none placeholder:text-muted-foreground/70 hover:bg-muted focus:border-foreground/30 focus:bg-transparent";
type CampoTexto = "proximo_paso" | "fecha_proximo" | "motivo_perdida" | "contacto" | "cargo" | "medio" | "id_fiscal" | "nota";

/** Un dato que se edita en su sitio y se guarda al salir. */
function Dato({ a, campo, texto, pista, tipo }: { a: Cliente; campo: CampoTexto; texto: string; pista?: string; tipo?: "date" }) {
  const [v, setV] = useState(a[campo]);
  const guardar = () => { const x = v.trim(); if (x !== a[campo]) void cambiar(a, { [campo]: x }).then((bien) => { if (!bien) setV(a[campo]); }); };
  const comun = { id: campo, value: v, onBlur: guardar, className: caja };
  return (
    <>
      <label htmlFor={campo} className="self-start pt-2 text-muted-foreground">{texto}</label>
      {tipo ? <input {...comun} type={tipo} onChange={(e) => setV(e.target.value)} className={cn(caja, "w-fit")} />
        : <textarea {...comun} rows={1} placeholder={pista ?? "Agregar"} onChange={(e) => setV(e.target.value.replace(/\n/g, " "))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} className={cn(caja, "field-sizing-content resize-none")} />}
    </>
  );
}

/** Todo lo que se sabe de un cliente, lo que toca hacer con ella y lo que ha pasado. */
export function DetalleCliente({ cliente: a, org: o, alMover }: { cliente: Cliente; org: Org; alMover: typeof mover }) {
  const { data: ficha } = useSWR(a.ficha ? `/api/archivos?ruta=${encodeURIComponent(a.ficha)}` : null, leerArchivo);
  const abrePedir = usePedir();
  const { abrir } = useVisor();
  const pide = (comando: string) => abrePedir({ comando, texto: a.contacto ? `${a.contacto}, de ${a.empresa}` : a.empresa });
  const suyos = (bs: Org["bandeja"]) => bs.filter((b) => b.datos.empresa?.trim().toLowerCase() === a.empresa.toLowerCase());
  const textos = [...suyos(o.bandeja).map((b) => ({ b, cuando: "Por enviar" })), ...suyos(o.enviados).map((b) => ({ b, cuando: "Enviado" }))];
  const mal = descuido(a, o.actividad, o.hoy);
  const dato = (campo: CampoTexto, texto: string, x: { pista?: string; tipo?: "date" } = {}) => <Dato key={`${campo}${a[campo]}`} a={a} campo={campo} texto={texto} {...x} />;
  return (
    <div className="space-y-7">
      <div className="flex items-center gap-4 pr-10">
        <Inicial nombre={a.empresa} tam={60} />
        <div className="min-w-0 space-y-1.5"><SheetTitle className="text-lg leading-tight font-semibold">{a.empresa}</SheetTitle><Etapa cliente={a} etapas={o.etapas} alMover={alMover} /></div>
      </div>
      {a.etapa !== "no_contactar" && (
        <div className="flex flex-wrap gap-2">
          <BotonAgente quien="ventas" onClick={() => pide("correo")}>Escribirles</BotonAgente>
          <BotonAgente quien="ventas" onClick={() => pide("reunion")}>Preparar reunión</BotonAgente>
        </div>
      )}
      {mal && <p className="rounded-2xl bg-muted px-4 py-3 font-medium text-brand-text">{mal}</p>}
      <div className="-mr-2.5 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-1">
        {a.etapa === "perdido" && dato("motivo_perdida", "Por qué no", { pista: "Con sus palabras, si las dijeron" })}
        {dato("proximo_paso", "Próximo paso", { pista: "¿Qué sigue?" })}
        {dato("fecha_proximo", "Para cuándo", { tipo: "date" })}
        <span className="self-center text-muted-foreground">Prioridad</span>
        <div role="group" aria-label="Prioridad" className="flex gap-1 px-1 py-1">{(["alta", "media", "baja"] as const).map((x) => <button key={x} type="button" aria-pressed={a.prioridad === x} onClick={() => void cambiar(a, { prioridad: x })} className={cn("toque relative h-8 rounded-full px-3 text-sm capitalize outline-none focus-visible:ring-2 focus-visible:ring-ring", a.prioridad === x ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted")}>{x}</button>)}</div>
        {dato("contacto", "Contacto")}
        {dato("cargo", "Cargo")}
        {dato("medio", "Correo o celular")}
        {dato("id_fiscal", "Identificación fiscal")}
        {dato("nota", "Notas")}
      </div>
      <Historial cliente={a.id} hechos={suya(o, a)} />
      {textos.length > 0 && <section><h3 className="mb-1 font-semibold">Textos</h3>{textos.map(({ b, cuando }) => <button key={b.archivo} type="button" onClick={() => abrir(`bandeja/${b.archivo}`)} className="-mx-3 flex w-[calc(100%+1.5rem)] items-baseline gap-3 rounded-xl px-3 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><span className="min-w-0 flex-1 truncate font-medium">{b.datos.asunto || tipoBorrador(b)}</span><span className="shrink-0 text-sm text-muted-foreground">{cuando}</span></button>)}</section>}
      {ficha && <section className="border-t pt-6"><Texto>{ficha.replace(/^---\n[\s\S]*?\n---\n/, "").replace(/^\s*# .*\n/, "")}</Texto></section>}
    </div>
  );
}
