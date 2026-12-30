"use client";
import { Ellipsis } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Cara } from "@/components/comun/cara";
import { FichasArchivo } from "@/components/comun/fichas-archivo";
import { Texto } from "@/components/comun/texto";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { agente } from "@/lib/agentes";
import { cambiarTrabajo } from "@/lib/api";
import { duracion, hora, pedidoHumano } from "@/lib/frases";
import type { Trabajo } from "@/lib/tipos";
import { cn } from "@/lib/utils";

const intentar = (p: Promise<unknown>) => p.catch((e: Error) => toast.error(e.message));

/** Lo que está haciendo ahora mismo, con el tiempo que lleva. */
export function Ahora({ trabajo: t }: { trabajo: Pick<Trabajo, "id" | "ahora" | "inicio" | "fin" | "desdeApp"> }) {
  return (
    <div className="flex items-baseline gap-3" role="status">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={t.ahora} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.16 }} className="min-w-0 truncate text-muted-foreground">{t.ahora}</motion.span>
      </AnimatePresence>
      <span aria-hidden className="shrink-0 text-sm text-muted-foreground tabular-nums">{duracion(t.fin - t.inicio)}</span>
      {t.desdeApp && <button type="button" onClick={(e) => { e.stopPropagation(); void intentar(cambiarTrabajo(t.id, "detener")); }} className="toque relative z-10 shrink-0 text-sm font-medium outline-none hover:underline focus-visible:underline">Detener</button>}
    </div>
  );
}

function Recortado({ children }: { children: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const [largo, setLargo] = useState(false);
  const [abierto, setAbierto] = useState(false);
  useLayoutEffect(() => { const c = caja.current; if (c) setLargo(c.scrollHeight > 250); }, [children]);
  return (
    <>
      <div ref={caja} className={cn("overflow-hidden", !abierto && "max-h-[200px]", !abierto && largo && "desvanece", !largo && "max-h-none")}><Texto className="[&_h1]:mt-4 [&_h1]:mb-1 [&_h1]:text-base [&_h2]:mt-4 [&_h2]:mb-1 [&_h2]:text-base">{children}</Texto></div>
      {largo && !abierto && <button type="button" onClick={() => setAbierto(true)} className="toque relative mt-1 block font-medium outline-none hover:underline focus-visible:underline">Leer todo</button>}
    </>
  );
}

export function Publicacion({ trabajo: t }: { trabajo: Trabajo }) {
  const a = agente(t.agente);
  const ayudaron = t.equipo.filter((e) => e !== t.agente);
  return (
    <motion.article layout="position" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex gap-3 border-b py-6">
      <Link href={`/agente/${a.id}`} aria-label={a.nombre} className="h-fit rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"><Cara id={a.id} tam={44} gira={t.estado === "marcha"} /></Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <Link href={`/t/${t.id}`} className="group min-w-0 flex-1 outline-none focus-visible:underline">
            <p className="flex items-baseline gap-2"><span className="font-semibold">{a.nombre}</span><span className="text-sm text-muted-foreground">{hora(t.inicio)}{t.solo && ", empezó solo"}</span></p>
            <p className="line-clamp-2 text-muted-foreground group-hover:text-foreground">{pedidoHumano(t.pedido)}</p>
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger aria-label="Más opciones" className="toque relative -mt-1 grid size-8 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Ellipsis className="size-5" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-xl">
              {t.respuesta && <DropdownMenuItem onClick={() => void navigator.clipboard.writeText(t.respuesta!).then(() => toast("Copiado"), () => toast.error("No pude copiarla. Ábrela y cópiala a mano."))}>Copiar la respuesta</DropdownMenuItem>}
              <DropdownMenuItem onClick={() => void intentar(cambiarTrabajo(t.id, "ocultar").then(() => toast("Ya no aparece en el historial", { action: { label: "Deshacer", onClick: () => void intentar(cambiarTrabajo(t.id, "mostrar")) } })))}>Quitar del historial</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="mt-3 space-y-4">
          {t.estado === "marcha" ? <Ahora trabajo={t} />
            : t.estado === "fallo" ? <p className="text-brand-text">{t.error}</p>
              : t.estado === "detenido" ? <p className="text-muted-foreground">{t.solo ? "Se detuvo" : "Lo detuviste"} a los {duracion(t.fin - t.inicio)}.</p>
                : t.respuesta ? <Recortado>{t.respuesta}</Recortado> : null}
          <FichasArchivo rutas={t.archivos} />
          {t.estado !== "marcha" && t.pasos > 0 && (
            <Link href={`/t/${t.id}`} className="toque relative flex w-fit items-center gap-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:underline">
              {ayudaron.length > 0 && <span className="flex -space-x-1.5">{ayudaron.map((e) => <Cara key={e} id={e} tam={22} className="rounded-full ring-2 ring-background" />)}</span>}
              Ver cómo lo hizo
            </Link>
          )}
        </div>
      </div>
    </motion.article>
  );
}
