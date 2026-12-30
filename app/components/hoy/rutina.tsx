"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Cara } from "@/components/comun/cara";
import { Texto } from "@/components/comun/texto";
import { Cuadro } from "@/components/comun/cuadro";
import { Ahora } from "@/components/trabajo/publicacion";
import { Button } from "@/components/ui/button";
import { cambiarTrabajo, lanzar, useTrabajos } from "@/lib/api";
import { rutina } from "@/lib/hoy";
import type { Trabajo } from "@/lib/tipos";

/** El último pedido de una rutina del día que todavía no se dio por leído. */
export function useRutina(cual: "hoy" | "cierre"): Trabajo | undefined {
  const { data } = useTrabajos();
  const t = data?.find((x) => rutina(x, cual));
  return t && !t.visto && t.estado !== "detenido" ? t : undefined;
}

export const pedirRutina = (texto: string) => lanzar({ texto }).then(() => true, (e: Error) => { toast.error(e.message); return false; });

/** Lo que contesta Coordinación, en la misma pantalla donde se le preguntó. */
export function Contestacion({ trabajo: t }: { trabajo: Trabajo }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3 rounded-3xl bg-muted/60 p-5">
      <Cara id="manu" tam={36} gira={t.estado === "marcha"} />
      <div className="min-w-0 flex-1 pt-1.5">
        {t.estado === "marcha" ? <Ahora trabajo={t} /> : (
          <>
            {t.estado === "fallo" ? <p className="text-brand-text">{t.error}</p> : <Texto>{t.respuesta ?? ""}</Texto>}
            <div className="mt-4 flex gap-1"><Button size="lg" variant="outline" className="rounded-full px-4" onClick={() => void cambiarTrabajo(t.id, "visto").catch((e: Error) => toast.error(e.message))}>Listo, lo leí</Button><Button size="lg" variant="ghost" className="rounded-full" nativeButton={false} render={<Link href={`/t/${t.id}`} />}>Responder</Button></div>
          </>
        )}
      </div>
    </motion.div>
  );
}

/** Al final del día se cuenta lo que pasó fuera de la app y Coordinación lo reparte: clientes, plan y caja. */
export function Cierre() {
  const [texto, setTexto] = useState("");
  const [mandando, setMandando] = useState(false);
  const [oyendo, setOyendo] = useState(false);
  const t = useRutina("cierre");
  if (t) return <Contestacion trabajo={t} />;
  return (
    <form onSubmit={async (e) => { e.preventDefault(); setMandando(true); if (await pedirRutina(`/cierre ${texto.trim()}`)) setTexto(""); setMandando(false); }}>
      <Cuadro nombre="Qué pasó hoy" pista="Hablé con Ana. Pagué 60 de Google." valor={texto} poner={setTexto} desactivado={mandando} alCambiarVoz={setOyendo} />
      <div className="mt-2 flex items-center justify-between gap-4"><p className="text-sm text-muted-foreground">Actualiza los clientes, el plan y la caja.</p><BotonAgente type="submit" quien="manu" disabled={!texto.trim() || mandando || oyendo}>Anotarlo</BotonAgente></div>
    </form>
  );
}
