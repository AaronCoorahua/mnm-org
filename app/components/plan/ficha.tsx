"use client";
import { Check, ChevronDown, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Cara } from "@/components/comun/cara";
import { Cuadro } from "@/components/comun/cuadro";
import { usePedir } from "@/components/trabajo/pedir";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SheetTitle } from "@/components/ui/sheet";
import { PERSONAS, persona, separar } from "@/lib/agentes";
import { escribirTarea, useTrabajos } from "@/lib/api";
import { dia, LEERA, quienSigue } from "@/lib/frases";
import { columna, leFalta, porAprobar } from "@/lib/plan";
import type { AgenteId, Tarea } from "@/lib/tipos";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { empezar } from "./plan";

const campo = "w-full rounded-xl border bg-transparent px-3 py-2.5 outline-none focus:border-foreground/30";
const CAMPOS = ["tarea", "para", "inicio", "fin", "despues_de", "fija", "pedido", "nota", "resultado"] as const;
type Datos = Pick<Tarea, (typeof CAMPOS)[number]>;

/** Quitar una tarea la saca también de las que la esperaban: al deshacer, vuelven a esperarla. */
async function devolver(t: Tarea, siguen: Tarea[]) {
  const { id } = await escribirTarea({ accion: "nueva", datos: t });
  for (const x of siguen) await escribirTarea({ accion: "cambia", id: x.id, datos: { despues_de: x.despues_de.split(",").map((y) => (y === t.id ? id : y)).join(",") } });
}

/** Una tarea abierta: qué es, quién la hace, cuándo, qué va antes y qué se le dice exactamente al agente. */
export function FichaTarea({ tarea: t, todas, hoy, alSalir }: { tarea?: Tarea; todas: Tarea[]; hoy: string; alSalir: () => void }) {
  const { data: trabajos } = useTrabajos();
  const [d, setD] = useState<Datos>(() => (t ? { tarea: t.tarea, para: t.para, inicio: t.inicio, fin: t.fin, despues_de: t.despues_de, fija: t.fija, pedido: t.pedido, nota: t.nota, resultado: t.resultado } : { tarea: "", para: "ventas", inicio: hoy, fin: hoy, despues_de: "", fija: "no", pedido: "", nota: "", resultado: "" }));
  const [oyendo, setOyendo] = useState(false); // Mientras habla el texto todavía cambia: no se guarda a medias.
  const pon = (x: Partial<Datos>) => setD((v) => ({ ...v, ...x }));
  const pedir = usePedir();
  const ayuda = t && separar(t.pedido);
  const cambio = !t || CAMPOS.some((c) => d[c] !== t[c]);
  const mio = d.para === "direccion";
  const ajena = mio && t?.nota && t.pide !== "direccion"; // La escribió quien la pidió: se lee, y lo que pasó va aparte.
  const previas = d.despues_de.split(",").filter(Boolean);
  const col = t && columna(t, trabajos);
  const falta = t ? leFalta({ ...t, despues_de: d.despues_de }, todas) : [];
  const siguen = t ? todas.filter((x) => x.despues_de.split(",").includes(t.id)) : [];

  const guardar = () => (t ? escribirTarea({ accion: "cambia", id: t.id, datos: d }) : escribirTarea({ accion: "nueva", datos: d }));
  const hacer = (p: Promise<unknown>, luego?: () => void) => p.then(luego, (e: Error) => toast.error(e.message));
  const estado = (e: Tarea["estado"]) => hacer((cambio ? guardar() : Promise.resolve(undefined)).then((g) => escribirTarea({ accion: "cambia", id: t!.id, datos: { estado: e, ...(e === "por_hacer" ? { trabajo: "" } : {}) } }).then((r) => { const que = [quienSigue(r.sigue), g?.leera && LEERA].filter(Boolean).join(". "); if (que) toast("Hecho", { description: que }); })), alSalir);

  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void hacer(guardar().then((r) => { if (!t) alSalir(); else if (r.leera) toast("Guardado", { description: LEERA }); })); }}>
      <SheetTitle className="sr-only">{t?.tarea ?? "Tarea nueva"}</SheetTitle>
      <textarea autoFocus={!t} rows={1} value={d.tarea} onChange={(e) => pon({ tarea: e.target.value.replace(/\n/g, " ") })} aria-label="Qué hay que hacer" placeholder="¿Qué hay que hacer?" className="field-sizing-content w-[calc(100%-2.5rem)] resize-none bg-transparent text-lg leading-snug font-semibold outline-none placeholder:text-muted-foreground" />

      {t && (
        <div className="flex flex-wrap gap-2">
          {col === "por_hacer" && !mio && <BotonAgente quien={d.para as AgenteId} onClick={() => void hacer((cambio ? guardar() : Promise.resolve()).then(() => empezar([t.id])), alSalir)}>{porAprobar(t) ? "Aprobar y empezar" : falta.length ? "Empezar igual" : t.trabajo ? "Reintentar" : "Empezar"}</BotonAgente>}
          {col !== "hecho" && (col !== "por_hacer" || mio) && col !== "en_marcha" && <Button type="button" size="lg" disabled={oyendo} className="rounded-full px-5" onClick={() => void estado("hecho")}><Check />{col === "por_revisar" ? "Está bien" : "Ya lo hice"}</Button>}
          {col === "en_marcha" && !t.trabajo && <Button type="button" size="lg" disabled={oyendo} className="rounded-full px-5" onClick={() => void estado("hecho")}><Check />Ya lo hice</Button>}
          {t.trabajo && <Button size="lg" variant="outline" className="rounded-full px-5" nativeButton={false} render={<Link href={`/t/${t.trabajo}`} />}>{col === "en_marcha" ? "Ver cómo va" : "Ver lo que hizo"}</Button>}
          {(col === "hecho" || col === "por_revisar") && <Button type="button" size="lg" variant="ghost" className="rounded-full" onClick={() => void estado("por_hacer")}>Volver a pendiente</Button>}
          {mio && col === "por_hacer" && ayuda?.comando && <BotonAgente quien={ayuda.comando.agente} onClick={() => pedir({ comando: ayuda.comando!.id, texto: ayuda.resto })}>Hacerlo con ayuda</BotonAgente>}
        </div>
      )}
      {t && porAprobar(t) && <p className="rounded-2xl bg-muted px-4 py-3">{persona(t.pide).nombre} quiere cambiar esta app. No empieza hasta que lo apruebes: lee abajo lo que se le va a decir al Editor.</p>}
      {falta.length > 0 && col === "por_hacer" && <p className="rounded-2xl bg-muted px-4 py-3">Primero hay que terminar: {falta.map((x) => x.tarea).join("; ")}.</p>}

      <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-3">
        <span className="text-muted-foreground">La hace</span>
        <DropdownMenu>
          <DropdownMenuTrigger className="toque relative flex h-10 w-fit items-center gap-2 rounded-full border pr-3 pl-1.5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Cara id={d.para} tam={28} />{persona(d.para).nombre}<ChevronDown className="size-4 text-muted-foreground" /></DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52 rounded-xl">{PERSONAS.map((x) => <DropdownMenuItem key={x} onClick={() => pon({ para: x })}><Cara id={x} tam={22} />{persona(x).nombre}</DropdownMenuItem>)}</DropdownMenuContent>
        </DropdownMenu>
        {t && t.pide !== t.para && <><span className="text-muted-foreground">La pidió</span><span className="flex items-center gap-2 py-1.5 pl-1.5"><Cara id={t.pide} tam={28} />{persona(t.pide).nombre}</span></>}
        <label htmlFor="inicio" className="text-muted-foreground">Empieza</label>
        <input id="inicio" type="date" required value={d.inicio} onChange={(e) => pon({ inicio: e.target.value, ...(e.target.value > d.fin ? { fin: e.target.value } : {}) })} className={cn(campo, "w-fit")} />
        <label htmlFor="fin" className="text-muted-foreground">Termina</label>
        <input id="fin" type="date" required min={d.inicio} value={d.fin} onChange={(e) => pon({ fin: e.target.value })} className={cn(campo, "w-fit")} />
        <span className="self-start pt-2 text-muted-foreground">Después de</span>
        <div className="space-y-1.5">
          {previas.map((id) => { const x = todas.find((y) => y.id === id); return x && <button key={id} type="button" aria-label={`Quitar ${x.tarea}`} title="Quitar" onClick={() => pon({ despues_de: previas.filter((y) => y !== id).join(",") })} className="flex w-full items-center gap-2 rounded-xl bg-muted px-2.5 py-2 text-left text-sm outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring"><Cara id={x.para} tam={20} /><span className="min-w-0 flex-1 truncate">{x.tarea}</span><X className="size-4 shrink-0 text-muted-foreground" /></button>; })}
          <DropdownMenu>
            <DropdownMenuTrigger className="toque relative flex h-9 items-center gap-1 text-muted-foreground outline-none hover:text-foreground focus-visible:underline">{previas.length ? "Agregar otra" : "Ninguna"}<ChevronDown className="size-4" /></DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-80 w-80 overflow-y-auto rounded-xl">{todas.filter((x) => x.id !== t?.id && !previas.includes(x.id) && x.estado !== "hecho").map((x) => <DropdownMenuItem key={x.id} onClick={() => pon({ despues_de: [...previas, x.id].join(",") })}><Cara id={x.para} tam={22} /><span className="truncate">{x.tarea}</span></DropdownMenuItem>)}</DropdownMenuContent>
          </DropdownMenu>
        </div>
        {previas.length > 0 && col !== "hecho" && (
          <>
            <label htmlFor="adelanta" className="self-start text-muted-foreground">Adelantar</label>
            <div className="flex items-center gap-3"><Switch id="adelanta" checked={d.fija !== "si"} onCheckedChange={(si) => pon({ fija: si ? "no" : "si" })} /><span className="text-sm text-muted-foreground">{d.fija === "si" ? "Espera a su fecha" : "Si lo anterior termina antes, empieza ese día"}</span></div>
          </>
        )}
      </div>

      {(!mio || Boolean(t?.pedido && !t.pedido.startsWith("/"))) && <Cuadro etiqueta={mio ? "Qué hacer" : "Lo que le vas a decir"} valor={d.pedido} poner={(x) => pon({ pedido: x })} alCambiarVoz={setOyendo} pista={d.tarea || "Si lo dejas vacío, recibe el título"} />}
      {ajena ? <div className="space-y-1.5"><p className="text-muted-foreground">Nota de {persona(t.pide).nombre}</p><p className="rounded-xl bg-muted px-3 py-2.5 break-words whitespace-pre-wrap">{t.nota}</p></div>
        : (!mio || !t || t.nota) && <Cuadro etiqueta="Notas" valor={d.nota} poner={(x) => pon({ nota: x })} alCambiarVoz={setOyendo} pista={mio ? "Lo que convenga recordar" : siguen.length ? `Lo leerá ${persona(siguen[0].para).nombre} cuando le toque` : "Lo que convenga recordar"} />}
      {mio && t && <Cuadro etiqueta="Qué pasó" valor={d.resultado} poner={(x) => pon({ resultado: x })} alCambiarVoz={setOyendo} pista={siguen.length ? `Lo leerá ${persona(siguen[0].para).nombre} cuando le toque` : "Lo que convenga recordar"} />}
      {siguen.length > 0 && <div><p className="mb-1.5 text-muted-foreground">Cuando termine, sigue</p>{siguen.map((x) => <p key={x.id} className="flex items-center gap-2 py-1"><Cara id={x.para} tam={24} /><span className="flex-1 truncate">{x.tarea}</span><span className="text-sm text-muted-foreground">{dia(x.inicio)}</span></p>)}</div>}

      <div className="sticky -bottom-6 -mx-1 flex items-center gap-2 border-t bg-popover px-1 py-4 sm:-bottom-8">
        <Button type="submit" size="lg" variant={t ? "outline" : "default"} disabled={!cambio || !d.tarea.trim() || oyendo} className="rounded-full px-5">{t ? "Guardar cambios" : "Agregar al plan"}</Button>
        {t && <Button type="button" size="lg" variant="ghost" className="ml-auto rounded-full text-muted-foreground" onClick={() => void hacer(escribirTarea({ accion: "quita", id: t.id }), () => { alSalir(); toast("Tarea quitada", { action: { label: "Deshacer", onClick: () => void hacer(devolver(t, siguen)) } }); })}><Trash2 />Quitar</Button>}
      </div>
    </form>
  );
}
