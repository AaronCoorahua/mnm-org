"use client";
import { UsersRound } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { Modelo } from "@/components/agente/modelo";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Cara } from "@/components/comun/cara";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { AGENTES, agente } from "@/lib/agentes";
import { useTrabajos } from "@/lib/api";
import type { AgenteId } from "@/lib/tipos";
import { Muro } from "./muro";
import { usePedir } from "./pedir";

const uno = "group flex w-[72px] flex-col whitespace-nowrap sm:w-[66px] items-center gap-1.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring";
const cara = "transition-transform duration-200 ease-suave group-hover:scale-105 group-active:scale-95";

/** El equipo arriba del todo: una cara abre lo que ha hecho. El anillo de colores gira en quien está trabajando. */
export function Historias() {
  const { data } = useTrabajos();
  const ocupados = new Set(data?.filter((t) => t.estado === "marcha").flatMap((t) => t.equipo));
  return (
    <nav aria-label="Tu equipo" className="sin-barra -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:justify-between sm:gap-0 sm:overflow-visible sm:px-0">
      {AGENTES.map((a, i) => (
        <motion.div key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
          <Link href={`/?agente=${a.id}`} scroll={false} className={uno}>
            <span className={cara}><Cara id={a.id} tam={62} anillo gira={ocupados.has(a.id)} /></span>
            <span className="text-xs">{a.nombre}</span>
            {ocupados.has(a.id) && <span className="sr-only">está trabajando</span>}
          </Link>
        </motion.div>
      ))}
      <Link href="/?agente=todos" scroll={false} className={uno}><span className={`grid size-[62px] place-items-center rounded-full bg-muted ${cara}`}><UsersRound className="size-6" strokeWidth={1.75} /></span><span className="text-xs">Todos</span></Link>
    </nav>
  );
}

/** Lo que ha hecho uno, o todos, sin salir de Hoy. */
export function PanelAgente({ id }: { id: AgenteId | "todos" }) {
  const pedir = usePedir();
  if (id === "todos") return <><SheetTitle className="mb-4 pr-10 text-lg font-semibold">Lo que ha hecho tu equipo</SheetTitle><Muro /></>;
  const a = agente(id);
  return (
    <>
      <div className="flex items-center gap-4 pr-10"><Cara id={id} tam={60} /><div><SheetTitle className="text-lg font-semibold">{a.nombre}</SheetTitle><p className="text-muted-foreground">{a.frase}</p><Modelo id={id} /></div></div>
      <div className="mt-5 flex gap-1 border-b pb-5"><BotonAgente quien={id} onClick={() => pedir({ agente: id })}>Pedirle algo</BotonAgente><Button size="lg" variant="ghost" className="rounded-full" nativeButton={false} render={<Link href={`/agente/${id}`} />}>Sus archivos e instrucciones</Button></div>
      <Muro de={id} />
    </>
  );
}
