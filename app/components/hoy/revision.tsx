"use client";
import { Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Cara } from "@/components/comun/cara";
import { FichasArchivo } from "@/components/comun/fichas-archivo";
import { Texto } from "@/components/comun/texto";
import { CambioEditor } from "@/components/trabajo/cambio";
import { avisarQueEmpezo } from "@/components/trabajo/pedir";
import { Redactor } from "@/components/trabajo/redactor";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { agente } from "@/lib/agentes";
import { cambiarTrabajo, escribirTarea } from "@/lib/api";
import { pedidoHumano, quienSigue } from "@/lib/frases";
import type { Tarea, Trabajo } from "@/lib/tipos";

/** Lo que contestó un agente: se da por bueno o se le responde ahí mismo. */
export function Revision({ trabajo: t, tarea, alSalir }: { trabajo: Trabajo; tarea?: Tarea; alSalir: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const router = useRouter();
  const a = agente(t.agente);
  const cerrar = async () => {
    setOcupado(true);
    try {
      if (tarea && tarea.estado !== "hecho" && t.estado === "listo") {
        const { sigue } = await escribirTarea({ accion: "cambia", id: tarea.id, datos: { estado: "hecho" } });
        if (sigue?.length) toast("Hecho", { description: quienSigue(sigue) });
      }
      else await cambiarTrabajo(t.id, "visto");
      alSalir();
    } catch (e) { toast.error((e as Error).message); setOcupado(false); }
  };
  return (
    <div className="flex min-h-full flex-col gap-6">
      <div className="flex items-center gap-4 pr-10"><Cara id={a.id} tam={48} /><div className="min-w-0"><SheetTitle className="text-lg leading-snug font-semibold text-balance">{tarea?.tarea ?? pedidoHumano(t.pedido)}</SheetTitle><p className="text-muted-foreground">{a.nombre} {t.estado === "fallo" ? "no pudo terminar" : "terminó"}</p></div></div>
      <div className="flex-1 space-y-5">
        {t.estado === "fallo" ? <p className="text-brand-text">{t.error}</p> : t.respuesta && <Texto>{t.respuesta}</Texto>}
        <FichasArchivo rutas={t.archivos} max={12} />
        {a.id === "editor" && <CambioEditor de={t.id} />}
        <Link href={`/t/${t.id}`} className="toque relative block w-fit text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:underline">Ver cómo lo hizo</Link>
      </div>
      <div className="sticky -bottom-6 space-y-3 border-t bg-popover py-4 sm:-bottom-8">
        <Button size="lg" disabled={ocupado} onClick={() => void cerrar()} className="rounded-full px-5"><Check />{t.estado === "fallo" ? "Entendido" : tarea ? "Está bien" : "Listo, lo leí"}</Button>
        <Redactor seguir={t.id} agente={t.agente} pista={`Respóndele a ${a.nombre}`} alMandar={(id) => { alSalir(); avisarQueEmpezo(t.agente, () => router.push(`/t/${id}`)); }} />
      </div>
    </div>
  );
}
