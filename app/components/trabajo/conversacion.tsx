"use client";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Cara } from "@/components/comun/cara";
import { FichasArchivo } from "@/components/comun/fichas-archivo";
import { Barra, Cargando, TextoCargando } from "@/components/comun/esqueleto";
import { Panel } from "@/components/comun/panel";
import { Texto } from "@/components/comun/texto";
import { SheetTitle } from "@/components/ui/sheet";
import { agente } from "@/lib/agentes";
import { cambiarTrabajo, useTrabajo } from "@/lib/api";
import { dia, duracion, hora, pedidoHumano } from "@/lib/frases";
import type { TrabajoDetalle, Turno } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { Pasos } from "./pasos";
import { CambioEditor } from "./cambio";
import { Ahora } from "./publicacion";
import { Redactor } from "./redactor";

function Intercambio({ turno: u, trabajo: t, ultimo }: { turno: Turno; trabajo: TrabajoDetalle; ultimo: boolean }) {
  const vivo = ultimo && t.estado === "marcha";
  const [elegido, setElegido] = useState<boolean | null>(null);
  const [prompt, setPrompt] = useState(false);
  const abierto = elegido ?? vivo;
  const fin = u.pasos.at(-1)?.t ?? u.t;
  return (
    <div className="space-y-6">
      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto w-fit max-w-[85%] rounded-3xl bg-muted px-4 py-2.5 whitespace-pre-wrap break-words">{pedidoHumano(u.pedido)}</motion.p>
      <div className="space-y-4">
        {(u.pasos.length > 0 || u.prompt) && (
          <div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {/* ui: ok 24, no es una flecha de adorno: gira al abrir los pasos ahí mismo */}
              {u.pasos.length > 0 && <button type="button" aria-expanded={abierto} onClick={() => setElegido(!abierto)} className="toque relative flex items-center gap-1 outline-none hover:text-foreground focus-visible:underline">{vivo ? "Lo que va haciendo" : `Trabajó ${duracion(ultimo && t.turnos.length === 1 ? t.fin - t.inicio : fin - u.t)}`}<ChevronRight className={cn("size-4 transition-transform duration-200", abierto && "rotate-90")} /></button>}
              {u.prompt && <button type="button" onClick={() => setPrompt(true)} className="toque relative outline-none hover:text-foreground focus-visible:underline">Instrucciones que recibió</button>}
            </div>
            <AnimatePresence initial={false}>
              {abierto && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="mt-2"><Pasos pasos={u.pasos} de={t.agente} /></div></motion.div>}
            </AnimatePresence>
          </div>
        )}
        {vivo && <Ahora trabajo={t} />}
        {u.respuesta && !vivo && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><Texto>{u.respuesta}</Texto></motion.div>}
        {ultimo && t.estado === "fallo" && <p className="text-brand-text">{t.error}</p>}
        {ultimo && t.estado === "detenido" && <p className="text-muted-foreground">Lo detuviste. Puedes escribirle para que siga.</p>}
        {ultimo && !vivo && <FichasArchivo rutas={t.archivos} max={12} />}
      </div>
      {u.prompt && (
        <Panel abierto={prompt} alCerrar={() => setPrompt(false)}><SheetTitle className="mb-5 pr-10 text-lg font-semibold">Instrucciones que recibió</SheetTitle><Texto>{u.prompt}</Texto></Panel>
      )}
    </div>
  );
}

export function Conversacion({ id }: { id: string }) {
  const { data: t, error } = useTrabajo(id);
  const router = useRouter();
  const pie = useRef<HTMLDivElement>(null);
  const turnos = t?.turnos.length ?? 0;
  useEffect(() => { if (turnos > 1) pie.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [turnos]);
  const nuevo = Boolean(t && !t.visto && t.estado !== "marcha");
  useEffect(() => { if (nuevo) void cambiarTrabajo(id, "visto").catch(() => {}); }, [nuevo, id]);
  const a = t && agente(t.agente);
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-[720px] flex-col px-4 md:min-h-[calc(100dvh-2.5rem)]">
      <header className="sticky top-0 z-30 -mx-4 flex items-center gap-3 bg-background px-4 py-4">
        <button type="button" aria-label="Volver" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))} className="toque relative -ml-2 grid size-10 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="size-5" /></button>
        {a && <Link href={`/agente/${a.id}`} className="flex min-h-11 items-center gap-3 outline-none focus-visible:underline"><Cara id={a.id} tam={38} gira={t.estado === "marcha"} /><h1 className="font-semibold">{a.nombre}</h1></Link>}
        {t && <span className="ml-auto text-sm text-muted-foreground">{dia(t.inicio) === "Hoy" ? hora(t.inicio) : `${dia(t.inicio)}, ${hora(t.inicio)}`}</span>}
      </header>
      {!t && (error ? <p role="alert" className="py-20 text-center text-muted-foreground">{error.message}</p> : <><Cargando className="-mt-14 flex h-10 items-center gap-3 pl-11"><span className="size-[38px] rounded-full bg-muted" /><Barra className="w-28" /></Cargando><Cargando className="pt-10"><span className="ml-auto block h-11 w-2/3 rounded-3xl bg-muted" /></Cargando><TextoCargando className="mt-8" /></>)}
      <div className="flex-1 space-y-10 py-6">{t?.turnos.map((u, i) => <Intercambio key={`${u.t}-${i}`} turno={u} trabajo={t} ultimo={i === t.turnos.length - 1} />)}{t?.agente === "editor" && t.estado !== "marcha" && <CambioEditor de={id} />}</div>
      {t && t.estado !== "marcha" && <div className="sticky bottom-[3.6rem] z-20 bg-background pt-2 pb-4 md:bottom-0"><Redactor alMandar={(n) => { if (n !== id) router.replace(`/t/${n}`); }} seguir={t.id} agente={t.agente} pista={`Respóndele a ${a!.nombre}`} /></div>}
      <div ref={pie} />
    </div>
  );
}
