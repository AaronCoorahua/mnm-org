"use client";
import { useState } from "react";
import { toast } from "sonner";
import { BotonAgente } from "@/components/comun/boton-agente";
import { usePedir } from "@/components/trabajo/pedir";
import { Button } from "@/components/ui/button";
import { cambiarEjemplo } from "@/lib/api";
import type { Org } from "@/lib/tipos";

/** Recién instalada, los agentes no saben para quién trabajan: esto va antes que todo lo demás. Con el ejemplo puesto, recuerda que nada de lo que se ve es real. */
export function Primera({ org: o }: { org: Org }) {
  const pedir = usePedir();
  const [ocupado, setOcupado] = useState(false);
  const cambiar = (poner: boolean) => { setOcupado(true); void cambiarEjemplo(poner).catch((e: Error) => toast.error(e.message)).finally(() => setOcupado(false)); };
  if (o.ejemplo) return <p className="flex items-center justify-between gap-4 rounded-2xl bg-muted py-2 pr-2 pl-4">Estos datos son inventados.<Button variant="ghost" size="lg" disabled={ocupado} onClick={() => cambiar(false)} className="rounded-full px-4 hover:bg-background">Quitarlos</Button></p>;
  if (o.presentada) return null;
  return (
    <section className="rounded-2xl border p-5">
      <h2 className="text-lg font-semibold tracking-tight">Tu equipo todavía no sabe para quién trabaja</h2>
      <p className="mt-1 text-muted-foreground">Cuéntale qué vendes, a quién y qué quieres lograr.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <BotonAgente quien="manu" onClick={() => pedir({ comando: "empezar" })}>Contarlo</BotonAgente>
        <Button variant="ghost" size="lg" disabled={ocupado} onClick={() => cambiar(true)} className="rounded-full px-4">Mirar con datos inventados</Button>
      </div>
    </section>
  );
}
