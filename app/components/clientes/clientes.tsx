"use client";
import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Barra, Cargando, FilasCargando } from "@/components/comun/esqueleto";
import { Panel } from "@/components/comun/panel";
import { Pestanas } from "@/components/comun/pestanas";
import { useVisor } from "@/components/comun/visor";
import { usePedir } from "@/components/trabajo/pedir";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { descuido } from "@/lib/clientes";
import { escribirCliente, useOrg } from "@/lib/api";
import { useBusqueda, useDireccion } from "@/lib/direccion";
import type { Cliente } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { DetalleCliente } from "./detalle";
import { mover } from "./etapa";
import { Tabla } from "./tabla";
import { Tablero } from "./tablero";

function Nueva({ alCrear }: { alCrear: (nombre: string) => void }) {
  const [nombre, setNombre] = useState("");
  const crear = () => escribirCliente({ accion: "nueva", datos: { empresa: nombre.trim() } }).then(() => alCrear(nombre.trim()), (e: Error) => toast.error(e.message));
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void crear(); }}>
      <SheetTitle className="sr-only">Nuevo cliente</SheetTitle>
      <input autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} aria-label="Nombre del cliente" placeholder="Nombre del cliente" className="w-[calc(100%-2.5rem)] bg-transparent text-lg font-semibold outline-none placeholder:text-muted-foreground" />
      <Button type="submit" size="lg" disabled={!nombre.trim()} className="rounded-full px-5">Agregar</Button>
    </form>
  );
}

const marco = "flex min-h-[calc(100dvh-6rem)] flex-col px-4 pt-6 md:min-h-[calc(100dvh-2.5rem)] lg:px-8 lg:pt-9";
export const ClientesCargando = () => (
  <div className={marco}>
    <Cargando>
      <span className="block h-11 rounded-full bg-muted sm:max-w-sm" />
      <span className="h-[52px] sm:hidden" />
      <span className="mt-4 flex h-11 items-center gap-6 border-b max-sm:mt-[68px]"><Barra className="w-12" /><Barra className="w-16" /></span>
      <span className="mt-14 block divide-y border-t max-md:mt-3 max-md:border-0"><FilasCargando filas={8} cara={36} /></span>
    </Cargando>
  </div>
);

/** Cada cliente, en qué va y qué toca. Los agentes la mantienen al día y tú puedes cambiar cualquier cosa. */
export function Clientes() {
  const { data: o, error } = useOrg();
  const pedir = usePedir();
  const visor = useVisor();
  const [p, poner] = useDireccion();
  const [q, setQ] = useBusqueda();
  const solo = p.get("solo") === "descuidados";
  const [nueva, setNueva] = useState(false);
  const vista = p.get("ver") === "tablero" ? "tablero" : "tabla";
  if (!o) return error ? <p role="alert" className="py-24 text-center text-muted-foreground">{error.message}</p> : <ClientesCargando />;

  const elegida = o.embudo.find((a) => a.empresa === p.get("a"));
  const descuidados = o.embudo.filter((a) => descuido(a, o.actividad, o.hoy)).length;
  const pasa = (a: Cliente) => (!solo || !descuidados || Boolean(descuido(a, o.actividad, o.hoy))) && `${a.empresa} ${a.contacto} ${a.id_fiscal}`.toLowerCase().includes(q.trim().toLowerCase());
  const abrir = (a: Cliente) => poner({ a: a.empresa });
  // Si no se dio, se abre para anotar por qué: es lo que más enseña y lo primero que se olvida.
  const alMover: typeof mover = (a, e) => { mover(a, e); if (e === "perdido") abrir(a); };
  const vista_ = { org: o, pasa, abrir, alMover };
  return (
    <div className={marco}>
      <h1 className="sr-only">Clientes</h1>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full bg-muted px-4 focus-within:ring-2 focus-within:ring-ring sm:max-w-sm"><Search className="size-[18px] shrink-0 text-muted-foreground" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca un cliente" aria-label="Busca un cliente" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" /></label>
        <div className="flex flex-wrap gap-2 max-sm:order-last max-sm:basis-full sm:ml-auto">
          <BotonAgente quien="ventas" className="h-11" onClick={() => pedir({ comando: "llego" })}>Me escribió alguien</BotonAgente>
          <BotonAgente quien="ventas" variant="ghost" className="h-11" onClick={() => pedir({ comando: "prospectar" })}>Buscar más</BotonAgente>
        </div>
        <Button size="lg" variant="outline" aria-label="Agregar un cliente" className="h-11 rounded-full px-4 max-sm:w-11 max-sm:px-0" onClick={() => setNueva(true)}><Plus /><span className="max-sm:hidden">Cliente</span></Button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 border-b">
        <Pestanas id="clientes" valor={vista} alCambiar={(ver) => poner({ ver: ver === "tablero" ? ver : undefined })} opciones={[{ id: "tabla", texto: "Tabla" }, { id: "tablero", texto: "Tablero" }]} className="flex-1" />
        {visor.hallar("ventas/estrategia.md") && <button type="button" onClick={() => visor.abrir("ventas/estrategia.md")} className="toque relative h-8 rounded-full px-3 text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">Ver la estrategia</button>}
        {descuidados > 0 && <button type="button" aria-pressed={solo} onClick={() => poner({ solo: solo ? undefined : "descuidados" })} className={cn("toque relative h-8 rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", solo ? "bg-foreground text-background" : "text-brand-text hover:bg-muted")}>{descuidados === 1 ? "1 descuidado" : `${descuidados} descuidados`}</button>}
      </div>
      {!o.embudo.some(pasa) ? <p className="py-20 text-center text-muted-foreground">{q ? `Ninguno se llama “${q.trim()}”.` : "Todavía no hay clientes. Pídele a Ventas que busque los primeros."}</p> : vista === "tabla" ? <Tabla {...vista_} /> : <Tablero {...vista_} />}
      <Panel abierto={Boolean(elegida) || nueva} alCerrar={() => { setNueva(false); if (elegida) poner({ a: undefined }); }} clave={elegida?.id}>
        {elegida ? <DetalleCliente key={elegida.id} cliente={elegida} org={o} alMover={mover} /> : nueva && <Nueva alCrear={(a) => { setNueva(false); poner({ a }); }} />}
      </Panel>
    </div>
  );
}
