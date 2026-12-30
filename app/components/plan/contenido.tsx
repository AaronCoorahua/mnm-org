"use client";
import { Clapperboard, FileText, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Cuadro } from "@/components/comun/cuadro";
import { Panel } from "@/components/comun/panel";
import { Texto } from "@/components/comun/texto";
import { useVisor } from "@/components/comun/visor";
import { usePedir } from "@/components/trabajo/pedir";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { escribirPieza, useTrabajos } from "@/lib/api";
import { FORMATO, avance, borradorDe, cuando, porSemana, type Avance } from "@/lib/contenido";
import { dia, diaCorto } from "@/lib/frases";
import { diaSemana, sumar } from "@/lib/plan";
import type { Org, Pieza } from "@/lib/tipos";
import { cn } from "@/lib/utils";

const campo = "w-full rounded-xl border bg-transparent px-3 py-2.5 outline-none focus:border-foreground/30";
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const DICE: Record<Avance, string> = { publicado: "Publicado", falta_contar: "¿Cómo le fue?", lista: "Lista para publicar", atrasada: "Se pasó su día", en_marcha: "La están haciendo", por_empezar: "" };
const falla = (e: Error) => void toast.error(e.message);

function Fila({ p, dice, hoy, abrir }: { p: Pieza; dice: string; hoy: string; abrir: () => void }) {
  const I = p.formato === "video" ? Clapperboard : FileText, f = p.estado === "idea" ? "" : cuando(p);
  return (
    <button type="button" onClick={abrir} className="-mx-3 flex w-[calc(100%+1.5rem)] items-start gap-4 rounded-2xl px-3 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
      {f && <span className={cn("w-9 shrink-0 text-center leading-tight", f === hoy && "text-brand-text")}><span className="block text-sm text-muted-foreground">{DIAS[diaSemana(f)]}</span><span className="text-lg font-semibold tabular-nums">{Number(f.slice(8))}</span></span>}
      <span className="flex min-w-0 flex-1 max-sm:flex-col sm:gap-4">
      <span className="min-w-0 flex-1">
        <span className={cn("line-clamp-2 font-medium text-pretty", p.estado === "publicado" && "text-muted-foreground")}>{p.gancho}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground"><I className="size-3.5 shrink-0" /><span className="truncate">{[FORMATO[p.formato], p.canal && `para ${p.canal}`].filter(Boolean).join(" ")}{p.serie && `. ${p.serie}`}</span></span>
      </span>
      {dice && <span className={cn("shrink-0 pt-0.5 text-sm", /día|\?/.test(dice) ? "font-medium text-brand-text" : dice === DICE.lista ? "font-medium" : "text-muted-foreground")}>{dice}</span>}
      </span>
    </button>
  );
}

const CAMPOS = ["gancho", "fecha", "idea", "resultado"] as const;

/** Una pieza abierta: qué dice, cuándo sale, de dónde sale el hecho y de dónde se aprendió la forma. */
function Ficha({ p, org: o, alSalir }: { p: Pieza; org: Org; alSalir: () => void }) {
  const [d, setD] = useState(() => ({ gancho: p.gancho, fecha: p.fecha, idea: p.idea, resultado: p.resultado }));
  const [oyendo, setOyendo] = useState(false);
  const { abrir } = useVisor();
  const cambios = Object.fromEntries(CAMPOS.filter((c) => d[c].trim() !== p[c]).map((c) => [c, d[c].trim()]));
  const guardar = (x: Partial<Pieza>) => escribirPieza({ accion: "cambia", id: p.id, datos: x }).then(alSalir, falla);
  const quitar = () => escribirPieza({ accion: "cambia", id: p.id, datos: { estado: "descartado" } }).then(() => { alSalir(); toast("Quitada del calendario", { action: { label: "Deshacer", onClick: () => void escribirPieza({ accion: "cambia", id: p.id, datos: { estado: p.estado } }).catch(falla) } }); }, falla);
  const texto = borradorDe(p, o.bandeja), salio = p.estado === "publicado", idea = p.estado === "idea";
  const nota = (titulo: string, t: string) => t && <div className="space-y-1.5"><p className="text-muted-foreground">{titulo}</p><Texto className="break-words">{t}</Texto></div>;
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void guardar({ ...cambios, ...(idea && d.fecha ? { estado: "en_plan" } : {}) }); }}>
      <div className="pr-10"><SheetTitle className="mb-2 font-normal text-muted-foreground">{FORMATO[p.formato]}{p.canal && ` para ${p.canal}`}{salio && `, salió ${dia(p.publicado).toLowerCase()}`}</SheetTitle>
        <textarea rows={1} value={d.gancho} onChange={(e) => setD({ ...d, gancho: e.target.value.replace(/\n/g, " ") })} aria-label="Con qué empieza" className="field-sizing-content w-full resize-none bg-transparent text-lg leading-snug font-semibold outline-none" /></div>
      {texto && <Button type="button" size="lg" className="rounded-full px-5" onClick={() => abrir(`bandeja/${texto.archivo}`)}>Ver el texto listo</Button>}
      {salio && <Cuadro etiqueta="Cómo le fue" valor={d.resultado} poner={(x) => setD({ ...d, resultado: x })} alCambiarVoz={setOyendo} pista="420 vistas, 6 comentarios. Me escribió un cliente" />}
      {!salio && <label className="block space-y-1.5"><span className="text-muted-foreground">{idea ? "Ponle un día y se empieza a preparar" : "Sale el"}</span><input type="date" min={o.hoy} value={d.fecha} onChange={(e) => setD({ ...d, fecha: e.target.value })} className={cn(campo, "block w-fit")} /></label>}
      <Cuadro etiqueta="Qué cuenta" valor={d.idea} poner={(x) => setD({ ...d, idea: x })} alCambiarVoz={setOyendo} pista="El hecho, y con qué termina" />
      {nota("De dónde sale el hecho", p.fuente)}
      {nota("De dónde se aprendió la forma", p.referencia)}
      {nota("Qué aprendimos", p.aprendimos)}
      <div className="sticky -bottom-6 -mx-1 flex items-center gap-2 border-t bg-popover px-1 py-4 sm:-bottom-8">
        <Button type="submit" size="lg" disabled={oyendo || !d.gancho.trim() || !Object.keys(cambios).length || (!idea && !salio && !d.fecha)} className="rounded-full px-5">Guardar</Button>
        {!salio && <Button type="button" size="lg" variant="ghost" className="ml-auto rounded-full text-muted-foreground" onClick={() => void quitar()}>Quitar</Button>}
      </div>
    </form>
  );
}

/** Lo que se va a publicar, semana por semana. Growth lo llena los viernes; aquí se cambia, se le pone día a una idea y se cuenta cómo le fue. */
export function Contenido({ org: o, abierta, abrir }: { org: Org; abierta?: string; abrir: (id?: string) => void }) {
  const { data: trabajos } = useTrabajos();
  const pedir = usePedir();
  const visor = useVisor();
  const [nueva, setNueva] = useState("");
  const semanas = porSemana(o.contenido, o.hoy), ideas = o.contenido.filter((p) => p.estado === "idea"), elegida = o.contenido.find((p) => p.id === abierta);
  const nombre = (l: string, i: number) => (i === 0 ? "Esta semana" : l > o.hoy && i === 1 && l === sumar(semanas[0].lunes, 7) ? "La próxima" : `Del ${diaCorto(l).toLowerCase()} al ${diaCorto(sumar(l, 6)).toLowerCase()}`);
  const dice = (p: Pieza) => { const a = avance(p, { tareas: o.tareas, trabajos, bandeja: o.bandeja, hoy: o.hoy }), t = o.tareas.find((x) => x.id === p.tarea); return DICE[a] || (t ? `Se prepara ${diaCorto(t.inicio).toLowerCase()}` : ""); };
  return (
    <div className="w-full max-w-3xl space-y-9 py-6">
      <div className="flex flex-wrap items-center gap-2">
        <BotonAgente quien="growth" onClick={() => pedir({ comando: "calendario" })}>Planear más</BotonAgente>
        {visor.hallar("growth/estrategia.md") && <Button size="lg" variant="outline" className="rounded-full px-4" onClick={() => visor.abrir("growth/estrategia.md")}>Ver la estrategia</Button>}
      </div>
      {semanas.map(({ lunes, piezas }, i) => (
        <section key={lunes}><h2 className="mb-1 text-lg font-semibold tracking-tight">{nombre(lunes, i)}</h2>
          {piezas.length ? piezas.map((p) => <Fila key={p.id} p={p} hoy={o.hoy} dice={dice(p)} abrir={() => abrir(p.id)} />) : <p className="py-2 text-muted-foreground">Nada todavía.</p>}
        </section>
      ))}
      <section><h2 className="mb-1 text-lg font-semibold tracking-tight">Ideas sin día</h2>
        {ideas.map((p) => <Fila key={p.id} p={p} hoy={o.hoy} dice="" abrir={() => abrir(p.id)} />)}
        <form className="mt-2 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); void escribirPieza({ accion: "nueva", datos: { gancho: nueva.trim() } }).then(() => setNueva(""), falla); }}>
          <input value={nueva} onChange={(e) => setNueva(e.target.value)} aria-label="Una idea" placeholder="Escribe una idea" className={campo} />
          <Button type="submit" size="lg" variant="outline" disabled={!nueva.trim()} className="rounded-full px-4"><Plus />Guardar</Button>
        </form>
      </section>
      <Panel abierto={Boolean(elegida)} alCerrar={() => abrir()} clave={abierta}>{elegida && <Ficha key={elegida.id} p={elegida} org={o} alSalir={() => abrir()} />}</Panel>
    </div>
  );
}
