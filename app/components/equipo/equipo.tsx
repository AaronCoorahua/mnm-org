"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Modelo } from "@/components/agente/modelo";
import { Cara } from "@/components/comun/cara";
import { Barra, Cargando, FilasCargando } from "@/components/comun/esqueleto";
import { useVisor } from "@/components/comun/visor";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Pestanas } from "@/components/comun/pestanas";
import { Muro } from "@/components/trabajo/muro";
import { usePedir } from "@/components/trabajo/pedir";
import { Button } from "@/components/ui/button";
import { ACUERDOS, persona, PERSONAS } from "@/lib/agentes";
import { useOrg, usePases, useTrabajos } from "@/lib/api";
import { dia, diaCorto, hora } from "@/lib/frases";
import { columna } from "@/lib/plan";
import type { AgenteId, Pase, Persona } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { Automatico } from "./automatico";
import { LUGAR, Mapa } from "./mapa";
import { Proveedores } from "./proveedores";
import { Proyecto } from "./proyecto";
import { Gasto } from "./uso";

const cuando = (t: number) => (dia(t) === "Hoy" ? hora(t) : diaCorto(t));

function Entrega({ p, desde }: { p: Pase; desde?: Persona }) {
  const { abrir, hallar } = useVisor();
  const { data } = useOrg();
  const router = useRouter();
  const asunto = [...(data?.bandeja ?? []), ...(data?.enviados ?? [])].find((b) => p.ruta?.endsWith(`/${b.archivo}`))?.datos.asunto;
  const ir = () => (p.ruta && hallar(p.ruta) ? abrir(p.ruta) : router.push(p.tarea ? `/plan?tarea=${p.tarea}` : `/t/${p.trabajo}`));
  const otro = desde ? (p.de === desde ? p.a : p.de) : undefined;
  return (
    <button type="button" onClick={ir} className="-mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
      {otro ? <Cara id={otro} tam={32} /> : <span className="flex shrink-0 -space-x-2"><Cara id={p.de} tam={32} /><Cara id={p.a} tam={32} className="rounded-full ring-2 ring-background" /></span>}
      <span className="min-w-0 flex-1"><span className="line-clamp-2 text-sm font-medium">{asunto || p.que}</span><span className="block truncate text-sm text-muted-foreground">{otro ? persona(otro).nombre : `De ${persona(p.de).nombre} para ${p.a === "direccion" ? "ti" : persona(p.a).nombre}`}, {cuando(p.t).toLowerCase()}</span></span>
    </button>
  );
}

/** Lo que le llega o lo que entrega. Si aún no ha pasado nada, se cuenta qué es lo acordado. */
function Lado({ titulo, id, pases, sentido }: { titulo: string; id: Persona; pases: Pase[]; sentido: "de" | "a" }) {
  const suyos = pases.filter((p) => p[sentido] === id);
  const otro = sentido === "de" ? "a" : "de";
  const faltan = ACUERDOS.filter((x) => x[sentido] === id && !suyos.some((p) => p[otro] === x[otro]));
  if (!suyos.length && !faltan.length) return null;
  return (
    <section>
      <h3 className="mb-1 font-semibold">{titulo}</h3>
      {suyos.slice(0, 5).map((p) => <Entrega key={`${p.de}${p.a}${p.que}${p.t}`} p={p} desde={id} />)}
      {faltan.map((x) => <p key={x.que} className="flex items-center gap-3 py-2.5 text-sm text-muted-foreground"><Cara id={x[otro]} tam={32} className="opacity-60" /><span>{x.que}<span className="block">{x[otro] === "direccion" ? "Contigo" : `Con ${persona(x[otro]).nombre}`}, todavía no ha pasado</span></span></p>)}
    </section>
  );
}

const MapaCargando = () => (
  <Cargando className="pt-6 lg:flex lg:gap-5 lg:pt-12">
    <span className="relative mx-auto block aspect-[4/5] w-full max-w-[860px] sm:aspect-[1000/760] lg:max-w-[clamp(480px,calc((100dvh-250px)*1.31),860px)]">{PERSONAS.map((p) => <span key={p} className="absolute size-14 -translate-x-1/2 -translate-y-9 rounded-full bg-muted sm:size-[72px] sm:-translate-y-10" style={{ left: `${LUGAR[p][0]}%`, top: `${LUGAR[p][1]}%` }} />)}</span>
    <span className="mt-8 block lg:-mt-4 lg:w-[364px] lg:shrink-0 lg:px-3"><Barra className="mb-4 w-40" /><FilasCargando filas={6} cara={32} /></span>
  </Cargando>
);

function Mapeado() {
  const { data, error } = useOrg();
  const { data: trabajos } = useTrabajos();
  const { data: pases = [] } = usePases();
  const router = useRouter();
  const pedir = usePedir();
  const pedido = useSearchParams().get("quien") as Persona | null;
  const elegido = pedido && PERSONAS.includes(pedido) ? pedido : undefined;
  const elegir = (p?: Persona) => router.replace(p ? `/equipo?quien=${p}` : "/equipo", { scroll: false });
  if (!data) return error ? <p role="alert" className="py-24 text-center text-muted-foreground">{error.message}</p> : <MapaCargando />;

  const enMarcha = trabajos?.filter((t) => t.estado === "marcha") ?? [];
  const ocupados = new Set<Persona>(enMarcha.flatMap((t) => t.equipo));
  const abiertas = (p: Persona) => data.tareas.filter((t) => t.para === p && columna(t, trabajos) !== "hecho").sort((a, b) => a.inicio.localeCompare(b.inicio));
  const estado = (p: Persona) => {
    const ahora = enMarcha.find((t) => (t.equipo as Persona[]).includes(p));
    if (ahora) return ahora.agente === p && ahora.ahora ? ahora.ahora : "Trabajando";
    const [sigue] = abiertas(p);
    if (p === "direccion" && data.bandeja.length) return `${data.bandeja.length} por revisar`;
    return sigue ? `${sigue.inicio <= data.hoy ? "Le toca" : diaCorto(sigue.inicio)}: ${sigue.tarea}` : "Libre";
  };
  const suyas = elegido ? abiertas(elegido) : [];

  return (
    <div className="-mx-4 overflow-x-clip px-4 pt-6 lg:mx-0 lg:flex lg:min-h-0 lg:flex-1 lg:gap-5 lg:px-0 lg:pt-0">
      <div className="min-w-0 flex-1 lg:overflow-y-auto lg:px-5 lg:pt-12 lg:pb-6">
        <Mapa pases={pases} ocupados={ocupados} estado={estado} elegido={elegido} elegir={elegir} />
        {!elegido && <p className="mt-10 text-center text-sm text-balance text-muted-foreground">Toca a alguien para ver qué recibe y qué entrega.</p>}
      </div>
      {/* En una pantalla ancha se desplaza por su cuenta y el mapa se queda quieto; al elegir a otro, empieza arriba. */}
      <aside className="mt-8 lg:mt-0 lg:flex lg:w-[364px] lg:shrink-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={elegido ?? "todos"} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="space-y-7 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:px-3 lg:pt-6 lg:pb-10">
            {elegido ? (
              <>
                <div className="flex items-center gap-4"><Cara id={elegido} tam={60} /><div><h2 className="text-lg font-semibold">{persona(elegido).nombre}</h2><p className="text-muted-foreground">{persona(elegido).frase}</p>{elegido !== "direccion" && <Modelo id={elegido} />}</div></div>
                {elegido !== "direccion" && <div className="flex gap-1"><BotonAgente quien={elegido as AgenteId} onClick={() => pedir({ agente: elegido as AgenteId })}>Pedirle algo</BotonAgente><Button size="lg" variant="ghost" className="rounded-full" nativeButton={false} render={<Link href={`/agente/${elegido}`} />}>Ver su perfil</Button></div>}
                {suyas.length > 0 && <section><h3 className="mb-1 font-semibold">{elegido === "direccion" ? "Te toca" : "Le toca"}</h3>{suyas.slice(0, 5).map((t) => <Link key={t.id} href={`/plan?tarea=${t.id}`} className="-mx-3 flex items-baseline gap-3 rounded-xl px-3 py-3 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><span className="flex-1 font-medium">{t.tarea}</span><span className={t.fin < data.hoy ? "font-medium text-brand-text" : "text-muted-foreground"}>{diaCorto(t.inicio)}</span></Link>)}</section>}
                <Lado titulo={elegido === "direccion" ? "Te llega" : "Recibe"} id={elegido} pases={pases} sentido="a" />
                <Lado titulo={elegido === "direccion" ? "Pides" : "Entrega"} id={elegido} pases={pases} sentido="de" />
              </>
            ) : (
              <section>
                <h2 className="mb-2 font-semibold">Lo último que se pasaron</h2>
                {pases.length ? pases.slice(0, 9).map((p) => <Entrega key={`${p.de}${p.a}${p.que}${p.t}`} p={p} />) : <p className="text-muted-foreground">Todavía nada. Cuando un agente use algo que hizo otro, lo verás aquí.</p>}
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </aside>
    </div>
  );
}

export const EquipoCargando = () => <div className="px-4 pt-6 lg:px-8 lg:pt-9"><Cargando className="flex h-[45px] items-center gap-6 border-b"><Barra className="w-28" /><Barra className="w-20" /><Barra className="w-16" /><Barra className="w-10" /></Cargando></div>;

/** El equipo: cómo se reparten el trabajo y todo lo que han hecho. */
export function Equipo() {
  const router = useRouter();
  const pedida = useSearchParams().get("ver");
  const ver = pedida === "historial" || pedida === "automatico" || pedida === "proyecto" || pedida === "proveedores" || pedida === "uso" ? pedida : "mapa";
  return (
    <div className={cn("px-4 pt-6 lg:px-8 lg:pt-9", ver === "mapa" && "lg:-mb-10 lg:flex lg:h-dvh lg:flex-col")}>
      <h1 className="sr-only">Equipo</h1>
      <Pestanas id="equipo" valor={ver} alCambiar={(v) => router.replace(v === "mapa" ? "/equipo" : `/equipo?ver=${v}`, { scroll: false })} opciones={[{ id: "mapa", texto: "Quién hace qué" }, { id: "automatico", texto: "Automático" }, { id: "proyecto", texto: "Proyecto" }, { id: "proveedores", texto: "Proveedores" }, { id: "historial", texto: "Historial" }, { id: "uso", texto: "Uso" }]} className="sin-barra overflow-x-auto overflow-y-hidden border-b" />
      {ver === "historial" ? <div className="mx-auto max-w-[660px] pt-4"><Muro /></div> : ver === "automatico" ? <Automatico /> : ver === "proyecto" ? <Proyecto /> : ver === "proveedores" ? <Proveedores /> : ver === "uso" ? <Gasto /> : <Mapeado />}
    </div>
  );
}
