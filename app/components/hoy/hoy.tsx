"use client";
import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Borrador } from "@/components/bandeja/borrador";
import { deQuien, paraQuien, tipoBorrador } from "@/components/bandeja/tipos";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Cara } from "@/components/comun/cara";
import { Barra, Cargando, FilasCargando } from "@/components/comun/esqueleto";
import { Panel } from "@/components/comun/panel";
import { FichaTarea } from "@/components/plan/ficha";
import { empezar } from "@/components/plan/plan";
import { CambioEditor } from "@/components/trabajo/cambio";
import { Historias, PanelAgente } from "@/components/trabajo/historias";
import { avisarQueEmpezo, usePedir } from "@/components/trabajo/pedir";
import { Ahora } from "@/components/trabajo/publicacion";
import { Redactor } from "@/components/trabajo/redactor";
import { Ritmo, RitmoCargando } from "@/components/plan/ritmo";
import { SheetTitle } from "@/components/ui/sheet";
import { AGENTES, persona, separar } from "@/lib/agentes";
import { escribirTarea, useAutomatico, useEditor, useOrg, useTrabajos } from "@/lib/api";
import { nombreDe, salePieza } from "@/lib/contenido";
import { pendiente } from "@/lib/editor";
import { dia, diaCorto, fechaLarga, pedidoHumano, quienSigue } from "@/lib/frases";
import { miDia, type PorRevisar } from "@/lib/hoy";
import type { AgenteId, Borrador as Tipo, Org, Persona, Tarea, Trabajo } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { Primera } from "./primera";
import { Revision } from "./revision";
import { Cierre, Contestacion, pedirRutina, useRutina } from "./rutina";

const fila = "relative -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-4 rounded-2xl px-3 py-3";

/** Una fila que se toca entera y abre algo en el panel. `a` es lo que va en la dirección. */
function Fila({ cara, titulo, abajo, a, children }: { cara: Persona; titulo: string; abajo?: React.ReactNode; a: string; children?: React.ReactNode }) {
  return (
    <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -24 }} className={cn(fila, "transition-colors hover:bg-muted")}>
      <Link href={`/?${a}`} replace scroll={false} className="toda-la-fila flex min-w-0 flex-1 items-center gap-4">
        <Cara id={cara} tam={44} />
        <span className="min-w-0 flex-1"><span className="line-clamp-2 font-medium">{titulo}</span>{abajo && <span className="line-clamp-2 text-sm text-muted-foreground">{abajo}</span>}</span>
      </Link>
      {children && <div className="relative z-10 shrink-0">{children}</div>}
    </motion.div>
  );
}

/** Una tarea tuya: el círculo la da por hecha, el texto la abre. */
function Mia({ t, hoy, sigue }: { t: Tarea; hoy: string; sigue?: Tarea }) {
  const pedir = usePedir();
  const { comando, resto } = separar(t.pedido);
  const luego = t.inicio > hoy;
  const marcar = (estado: "hecho" | "por_hacer") => escribirTarea({ accion: "cambia", id: t.id, datos: { estado } });
  const hecha = () => marcar("hecho").then((r) => toast("Hecho", { description: quienSigue(r.sigue) ?? t.tarea, action: { label: "Deshacer", onClick: () => void marcar("por_hacer").catch((e: Error) => toast.error(e.message)) } }), (e: Error) => toast.error(e.message));
  return (
    <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -24 }} className={cn(fila, "transition-colors hover:bg-muted")}>
      <button type="button" aria-label={`Marcar como hecho: ${t.tarea}`} title="Ya lo hice" onClick={() => void hecha()} className="group/c relative z-10 grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="grid size-6 place-items-center rounded-full border-2 border-foreground/25 text-transparent transition-colors group-hover/c:border-foreground group-hover/c:text-foreground group-active/c:bg-foreground group-active/c:text-background"><Check className="size-3.5" strokeWidth={3} /></span>
      </button>
      <Link href={`/?tarea=${t.id}`} replace scroll={false} className="toda-la-fila min-w-0 flex-1">
        <span className={cn("line-clamp-2 font-medium", luego && "text-muted-foreground")}>{t.tarea}</span>
        <span className="line-clamp-2 text-sm text-muted-foreground"><span className={cn(t.fin < hoy && "font-medium text-brand-text")}>{luego ? dia(t.inicio) : t.fin < hoy ? `Era para el ${diaCorto(t.fin).toLowerCase()}` : t.fin === hoy ? "Hoy" : `Hasta el ${diaCorto(t.fin).toLowerCase()}`}</span>{sigue && `. ${persona(sigue.para).nombre} espera esto para seguir`}</span>
      </Link>
      {comando && <BotonAgente quien={comando.agente} className="z-10 max-sm:hidden" onClick={() => pedir({ comando: comando.id, texto: resto })}>Con ayuda</BotonAgente>}
    </motion.div>
  );
}

/** Si trabajan solos y qué es lo próximo que harán. */
function Solos() {
  const { data: a } = useAutomatico();
  if (!a) return null;
  const sigue = a.rutinas.filter((r) => r.sigue).sort((x, y) => x.sigue! - y.sigue!)[0];
  return <p className="pt-2 text-sm text-muted-foreground">{a.activo ? <>{a.usados >= a.tope ? `Llegaron al tope de hoy: ${a.tope} trabajos. Siguen mañana.` : "Trabajan solos."}{a.usados < a.tope && sigue && ` Lo próximo: ${sigue.nombre.toLowerCase()}, ${dia(sigue.sigue!).toLowerCase()} a las ${sigue.hora}.`}</> : "Solo trabajan cuando se lo pides."} <Link href="/equipo?ver=automatico" className="font-medium text-foreground outline-none hover:underline focus-visible:underline">{a.activo ? "Ver horarios" : "Que trabajen solos"}</Link></p>;
}

function Seccion({ titulo, cuenta, boton, children }: { titulo: string; cuenta?: number; boton?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-1 flex min-h-9 items-center justify-between gap-4"><h2 className="text-lg font-semibold tracking-tight">{titulo}{Boolean(cuenta) && <span className="ml-2 font-normal text-muted-foreground tabular-nums">{cuenta}</span>}</h2>{boton}</div>
      {children}
    </section>
  );
}

/** Qué es un texto y a dónde va: “Correo para info@cliente.pe”. */
const que = (b: Tipo) => `${tipoBorrador(b)}${paraQuien(b) && ` para ${paraQuien(b)}`}`;
const clave = (r: PorRevisar) => (r.borrador ? `b=${encodeURIComponent(r.borrador.archivo)}` : r.trabajo ? `r=${r.trabajo.id}` : `tarea=${r.tarea!.id}`);

const marco = "mx-auto max-w-[660px] px-4 pt-6 lg:pt-9";

const DiaCargando = () => (
  <Cargando className="mt-10">
    <span className="flex h-9 items-center"><Barra className="h-5 w-56" /></span>
    <RitmoCargando className="mt-6" />
    <span className="mt-9 mb-1 flex h-9 items-center"><Barra className="h-4 w-28" /></span>
    <FilasCargando />
  </Cargando>
);

/** Mientras se abre la página: las caras ya son las de verdad, y el cuadro y la lista tienen su lugar guardado. */
export const HoyCargando = () => <div className={marco}><Historias /><div className="mt-6 h-[58px] rounded-3xl border" /><div className="h-12" /><DiaCargando /></div>;

/** Las caras y el cuadro no esperan a los datos: se puede escribir desde el primer momento. */
export function Hoy() {
  const { data: o, error } = useOrg();
  const { data: trabajos } = useTrabajos();
  const router = useRouter();
  return (
    <div className={marco}>
      <Historias />
      <div className="mt-6"><Redactor corto pista="¿Qué quieres lograr?" alMandar={(id, quien) => avisarQueEmpezo(quien, () => router.push(`/t/${id}`))} /></div>
      {o && trabajos ? <Dia o={o} trabajos={trabajos} /> : error ? <p role="alert" className="py-24 text-center text-muted-foreground">{error.message}</p> : <DiaCargando />}
    </div>
  );
}

/** El día completo, en el orden en que se trabaja: revisar, hacer lo tuyo, poner a trabajar al equipo y cerrar. Nada de esto usa Claude hasta que tocas un botón con cara. */
function Dia({ o, trabajos }: { o: Org; trabajos: Trabajo[] }) {
  const router = useRouter();
  const p = useSearchParams();
  const consejo = useRutina("hoy");
  const cambio = useEditor().data?.cambio;

  const d = miDia(o, trabajos);
  // Mientras el cambio del Editor no esté puesto, lo que hay que decidir está en su tarjeta.
  const enTarjeta = pendiente(cambio) ? cambio.trabajo : undefined;
  if (enTarjeta) d.revisar = d.revisar.filter((r) => r.trabajo?.id !== enTarjeta);
  const salir = () => router.replace("/", { scroll: false });
  const agentes = d.listas.map((t) => t.para as AgenteId);
  const alDia = !enTarjeta && ![d.aprobar, d.revisar, d.ahora, d.listas, d.fallidas, d.marcha].some((l) => l.length);

  // Lo que está abierto en el panel lateral.
  const archivo = p.get("b"), enviado = o.enviados.find((b) => b.archivo === archivo), borrador = o.bandeja.find((b) => b.archivo === archivo) ?? enviado;
  const trabajo = trabajos.find((t) => t.id === p.get("r"));
  const tarea = o.tareas.find((t) => t.id === p.get("tarea"));
  const enviados = p.get("ver") === "enviados";
  const quien = p.get("agente") === "todos" ? "todos" : AGENTES.find((a) => a.id === p.get("agente"))?.id;

  return (
    <>
      <header className="mt-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="text-2xl font-semibold tracking-tight">{fechaLarga(o.hoy)}</h1>
        {!consejo && <BotonAgente quien="manu" onClick={() => void pedirRutina("/hoy")}>¿Por dónde empiezo?</BotonAgente>}
      </header>
      {o.presentada && <Ritmo datos={o.ritmo} className="mt-6" />}
      <div className="mt-9 space-y-10">
        <Primera org={o} />
        {consejo && <Contestacion trabajo={consejo} />}
        {alDia && o.presentada && <p className="text-lg text-muted-foreground">Estás al día. Nada te espera hoy.</p>}

        <CambioEditor />

        {(d.revisar.length > 0 || d.aprobar.length > 0 || o.enviados.length > 0) && (
          <Seccion titulo="Por revisar" cuenta={d.revisar.length + d.aprobar.length} boton={o.enviados.length > 0 && <Link href="/?ver=enviados" replace scroll={false} className="toque relative text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:underline">Ver lo enviado</Link>}>
            {!d.revisar.length && !d.aprobar.length && <p className="py-2 text-muted-foreground">Nada por ahora.</p>}
            <AnimatePresence initial={false} mode="popLayout">
              {d.aprobar.map((t) => <Fila key={`aprobar-${t.id}`} cara="editor" titulo={t.tarea} abajo={`${persona(t.pide).nombre} pide cambiar esta app. Léelo antes`} a={`tarea=${t.id}`} />)}
              {d.revisar.map((r) => (r.borrador
                ? <Fila key={clave(r)} cara={deQuien(r.borrador)} titulo={nombreDe(r.borrador, o.contenido) || r.tarea?.tarea || "Sin título"} abajo={<>{Boolean(r.borrador.avisos?.length) && <span className="font-medium text-aviso">Le falta algo. </span>}{que(r.borrador)}{!r.borrador.avisos?.length && salePieza(r.borrador, o.contenido, o.hoy) && `. ${salePieza(r.borrador, o.contenido, o.hoy)}`}</>} a={clave(r)} />
                : <Fila key={clave(r)} cara={r.tarea?.para ?? r.trabajo!.agente} titulo={r.tarea?.tarea ?? pedidoHumano(r.trabajo!.pedido)} abajo={r.trabajo?.estado === "fallo" ? <span className="text-brand-text">No pudo terminar</span> : r.trabajo?.respuesta?.split("\n").filter((l) => !/^\s*(#|\*\*[^*]+\*\*:?\s*$|$)/.test(l))[0]?.replace(/[*#`>|]|^\s*[-\d.]+ /g, "").trim() || "Terminó. Mira qué contestó"} a={clave(r)} />))}
            </AnimatePresence>
          </Seccion>
        )}

        {(d.ahora.length > 0 || d.pronto.length > 0) && (
          <Seccion titulo="Te toca a ti">
            <AnimatePresence initial={false} mode="popLayout">
              {[...d.ahora, ...d.pronto].map((t) => <Mia key={t.id} t={t} hoy={o.hoy} sigue={o.tareas.find((x) => x.para !== "direccion" && x.estado === "por_hacer" && x.despues_de.split(",").includes(t.id))} />)}
            </AnimatePresence>
          </Seccion>
        )}

        <Seccion titulo="Tu equipo" boton={d.listas.length > 0 && <BotonAgente quien={agentes} onClick={() => void empezar(d.listas.map((t) => t.id))}>{d.listas.length === 1 ? "Empezar" : `Empezar las ${d.listas.length}`}</BotonAgente>}>
          <AnimatePresence initial={false} mode="popLayout">
            {d.marcha.map((t) => (
              <motion.div key={t.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={cn(fila, "transition-colors hover:bg-muted")}>
                <Cara id={t.agente} tam={44} gira />
                <div className="min-w-0 flex-1"><Link href={`/t/${t.id}`} className="toda-la-fila font-medium">{o.tareas.find((x) => x.trabajo === t.id)?.tarea ?? pedidoHumano(t.pedido)}</Link><Ahora trabajo={t} /></div>
              </motion.div>
            ))}
            {d.fallidas.map((t) => <Fila key={t.id} cara={t.para} titulo={t.tarea} abajo={<span className="text-brand-text">{trabajos.find((x) => x.id === t.trabajo)?.estado === "detenido" ? "Lo detuviste" : "No pudo terminar"}</span>} a={`tarea=${t.id}`}><BotonAgente quien={t.para as AgenteId} onClick={() => void empezar([t.id])}>Reintentar</BotonAgente></Fila>)}
            {d.listas.map((t) => <Fila key={t.id} cara={t.para} titulo={t.tarea} abajo={`${persona(t.para).nombre}. ${t.fin < o.hoy ? "Va tarde" : "Lista para empezar"}`} a={`tarea=${t.id}`} />)}
          </AnimatePresence>
          {!d.marcha.length && !d.listas.length && !d.fallidas.length && (
            <p className="py-2 text-muted-foreground">Nadie está trabajando.{d.sigue && <> Lo próximo es {dia(d.sigue.inicio).toLowerCase()}: <Link href={`/?tarea=${d.sigue.id}`} replace scroll={false} className="font-medium text-foreground outline-none hover:underline focus-visible:underline">{d.sigue.tarea}</Link>.</>}</p>
          )}
          <Solos />
        </Seccion>

        <Seccion titulo="¿Qué pasó hoy?"><Cierre /></Seccion>
      </div>

      <Panel abierto={Boolean(borrador || trabajo || tarea || enviados || quien)} alCerrar={salir} clave={["b", "r", "tarea", "ver", "agente"].map((k) => p.get(k)).join()}>
          {borrador ? <Borrador key={`${borrador.archivo}${borrador.fecha}`} borrador={borrador} enviado={borrador === enviado} de={d.revisar.find((r) => r.borrador === borrador)} alSalir={salir} />
            : trabajo ? <Revision key={trabajo.id} trabajo={trabajo} tarea={o.tareas.find((t) => t.trabajo === trabajo.id)} alSalir={salir} />
              : tarea ? <FichaTarea key={tarea.id} tarea={tarea} todas={o.tareas} hoy={o.hoy} alSalir={salir} />
                : quien ? <PanelAgente key={quien} id={quien} /> : enviados && (
                  <>
                    <SheetTitle className="mb-4 pr-10 text-lg font-semibold">Lo que ya enviaste</SheetTitle>
                    {o.enviados.map((b) => <Fila key={b.archivo} cara={deQuien(b)} titulo={nombreDe(b, o.contenido) || "Sin título"} abajo={que(b)} a={`b=${encodeURIComponent(b.archivo)}`} />)}
                  </>
                )}
      </Panel>
    </>
  );
}
