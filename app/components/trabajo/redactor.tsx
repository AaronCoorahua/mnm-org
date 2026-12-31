"use client";
import { ArrowUp, ChevronDown, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Cara } from "@/components/comun/cara";
import { Voz } from "@/components/comun/voz";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AGENTES, COMANDOS, agente as buscar, comando as buscarComando, separar, type Comando } from "@/lib/agentes";
import { lanzar, useOrg, useTrabajos } from "@/lib/api";
import { nombreModelo } from "@/lib/frases";
import { suele } from "@/lib/hoy";
import { esMotor } from "@/lib/motores";
import type { AgenteId } from "@/lib/tipos";
import { cn } from "@/lib/utils";

type Props = { agente?: AgenteId; seguir?: string; inicial?: { comando?: string; texto?: string }; pista?: string; enfocar?: boolean; /** En una pantalla con más cosas: pocas fichas, y quién lo hace solo al escribir. */ corto?: boolean; alMandar?: (id: string, quien: AgenteId) => void };

/** Quién lo va a hacer, con qué modelo y cuánto suele tardar. Si ya se eligió a quién, eso no se repite. */
function Quien({ id, cmd, elegido }: { id: AgenteId; cmd?: Comando; elegido: boolean }) {
  const { data } = useOrg();
  const { data: trabajos = [] } = useTrabajos();
  const ms = suele(trabajos, (t) => { const c = separar(t.pedido).comando; return cmd ? c?.id === cmd.id : !c && t.agente === id; });
  const min = ms === undefined ? undefined : Math.round(ms / 60_000);
  const con = data?.modelos[id], gasta = `gasta de ${esMotor(con) ? "tu cuenta" : "tu plan"}.`;
  return <p className="mt-3 text-sm text-muted-foreground">{elegido ? `G${gasta.slice(1)}` : `Lo hace ${buscar(id).nombre} con ${con ? nombreModelo(con) : "Claude"} y ${gasta}`}{min !== undefined ? ` Suele tardar ${min > 1 ? `unos ${min} min` : "cerca de un minuto"}.` : ""}</p>;
}

/** Donde se pide todo. Una ficha elige el comando; escribir a secas también vale. */
export function Redactor({ agente: fijo, seguir, inicial, pista, enfocar, corto, alMandar }: Props) {
  const [cmd, setCmd] = useState<Comando | undefined>(() => buscarComando(inicial?.comando ?? ""));
  const [texto, setTexto] = useState(inicial?.texto ?? "");
  const [para, setPara] = useState<AgenteId>("manu");
  const elige = !fijo && !seguir;
  const agente = elige && para !== "manu" ? para : fijo;
  const quien = cmd?.agente ?? agente ?? "manu";
  const [mandando, setMandando] = useState(false);
  const [oyendo, setOyendo] = useState(false);
  const [todas, setTodas] = useState(false);
  const caja = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (oyendo && caja.current) caja.current.scrollTop = caja.current.scrollHeight; }, [texto, oyendo]);
  const buscado = /^\/(\w*)$/.exec(texto)?.[1];
  const fichas = seguir || cmd ? [] : COMANDOS.filter((c) => !c.deHoy && (!agente || agente === "manu" || c.agente === agente) && (buscado === undefined || c.id.startsWith(buscado)));
  const visibles = corto && !todas && buscado === undefined && !agente ? fichas.slice(0, 3) : fichas;
  const listo = Boolean(texto.trim() || (cmd && !cmd.obligatorio)) && !mandando && !oyendo;

  async function mandar() {
    const t = texto.trim();
    setMandando(true);
    try {
      const id = await lanzar({ texto: cmd ? `/${cmd.id} ${t}`.trim() : t, agente: cmd ? undefined : agente, seguir });
      setTexto(""); setCmd(undefined);
      alMandar?.(id, quien);
    } catch (e) { toast.error((e as Error).message); } finally { setMandando(false); }
  }
  function elegir(c: Comando) {
    setCmd(c);
    if (buscado !== undefined) setTexto("");
    caja.current?.focus();
  }

  return (
    <div className="min-w-0">
      <form onSubmit={(e) => { e.preventDefault(); if (listo) void mandar(); }}
        className="flex items-end gap-2 rounded-3xl border bg-background p-2 pl-3 transition-[border-color,box-shadow] duration-200 focus-within:border-foreground/25 focus-within:shadow-[0_4px_24px_-8px_rgb(0_0_0/0.14)]">
        {elige && !cmd && (
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={`Se lo dices a ${buscar(para).nombre}. Cambiar`} title={`Para ${buscar(para).nombre}`} className="toque relative mb-0.5 -ml-1 flex h-9 shrink-0 items-center gap-1 rounded-full pr-1.5 pl-0.5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Cara id={para} tam={32} /><ChevronDown className="size-4 text-muted-foreground" /></DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-80 rounded-xl">
              {AGENTES.map((a) => <DropdownMenuItem key={a.id} onClick={() => { setPara(a.id); requestAnimationFrame(() => caja.current?.focus()); }} className="items-start gap-3"><Cara id={a.id} tam={32} /><span><span className="block font-medium">{a.nombre}</span><span className="block text-sm text-muted-foreground">{a.frase}</span></span></DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <AnimatePresence initial={false}>
            {cmd && (
              <motion.span initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.16 }} className="mt-1 flex items-center gap-2 self-start rounded-full bg-muted py-1 pr-1 pl-1 text-sm font-medium">
                <Cara id={cmd.agente} tam={24} />{cmd.etiqueta}
                <button type="button" aria-label={`Quitar ${cmd.etiqueta}`} onClick={() => setCmd(undefined)} className="toque relative grid size-6 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"><X className="size-3.5" /></button>
              </motion.span>
            )}
          </AnimatePresence>
          <textarea ref={caja} value={texto} rows={1} maxLength={20_000} autoFocus={enfocar} readOnly={oyendo}
            aria-label="Qué necesitas" placeholder={oyendo ? "Te escucho" : cmd?.pista || pista || (agente ? "Cuéntale qué necesitas" : "Cuéntalo con tus palabras")}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (buscado !== undefined && fichas[0]) elegir(fichas[0]); else if (listo) void mandar(); }
              if (e.key === "Backspace" && !texto && cmd) setCmd(undefined);
            }}
            className={cn("field-sizing-content max-h-60 w-full resize-none bg-transparent px-1 py-2 text-base outline-none transition-colors placeholder:text-muted-foreground", oyendo && "text-foreground/65")} />
        </div>
        <Voz valor={texto} poner={setTexto} desactivado={mandando} alCambiar={(o) => { setOyendo(o); if (!o) requestAnimationFrame(() => caja.current?.focus()); }} />
        <button type="submit" aria-label="Pedir" disabled={!listo} className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-[background-color,opacity,transform] duration-200 hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-ring active:scale-95 disabled:bg-muted disabled:text-muted-foreground">
          <ArrowUp className="size-5" />
        </button>
      </form>
      {!seguir && (!corto || texto.trim() || cmd) && <Quien id={quien} cmd={cmd} elegido={fijo === quien} />}
      {fichas.length > 0 && (
        <div className={cn("flex flex-wrap gap-2", corto ? "mt-3" : "mt-5")}>
          {visibles.map((c) => (
            <button key={c.id} type="button" disabled={mandando} onClick={() => elegir(c)}
              className="toque relative flex h-9 items-center gap-2 rounded-full border pr-3 pl-1.5 text-sm outline-none transition-[background-color,transform] duration-200 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:scale-95">
              <Cara id={c.agente} tam={24} />{c.etiqueta}
            </button>
          ))}
          {visibles.length < fichas.length && <button type="button" onClick={() => setTodas(true)} className="toque relative h-9 rounded-full px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">Más</button>}
        </div>
      )}
    </div>
  );
}
