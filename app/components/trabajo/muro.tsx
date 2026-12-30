"use client";
import { ChevronDown, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useDeferredValue, useState } from "react";
import { Cara } from "@/components/comun/cara";
import { Barra, Cargando } from "@/components/comun/esqueleto";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AGENTES, agente } from "@/lib/agentes";
import { useTrabajos } from "@/lib/api";
import { useBusqueda, useDireccion } from "@/lib/direccion";
import { dia, pedidoHumano } from "@/lib/frases";
import type { AgenteId, Trabajo } from "@/lib/tipos";
import { Publicacion } from "./publicacion";

const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function Lista({ trabajos }: { trabajos: Trabajo[] }) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {trabajos.flatMap((t, i) => {
        const d = dia(t.inicio);
        const nuevo = d !== "Hoy" && d !== (i ? dia(trabajos[i - 1].inicio) : "");
        return [nuevo && <motion.p layout="position" key={d} className="pt-7 text-sm font-medium text-muted-foreground">{d}</motion.p>, <Publicacion key={t.id} trabajo={t} />];
      })}
    </AnimatePresence>
  );
}

const Esqueleto = () => (
  <Cargando>
    {[0, 1, 2].map((i) => <span key={i} className="flex gap-3 border-b py-6"><span className="size-11 shrink-0 rounded-full bg-muted" /><span className="flex-1 space-y-3 pt-1"><Barra className="w-28" /><Barra /><Barra className="w-2/3" /></span></span>)}
  </Cargando>
);

/** El día a día: todo lo que ha hecho el equipo, lo último primero. */
export function Muro({ de }: { de?: AgenteId }) {
  const { data, error } = useTrabajos();
  const [p, poner] = useDireccion();
  const quien = AGENTES.find((a) => a.id === p.get("de"))?.id;
  const setQuien = (id?: AgenteId) => poner({ de: id });
  const [q, setQ] = useBusqueda();
  const [buscando, setBuscando] = useState(Boolean(q));
  const consulta = plano(useDeferredValue(q).trim());
  const elegido = de ?? quien;
  const lista = data?.filter((t) => (!elegido || t.equipo.includes(elegido)) && (!consulta || plano(`${pedidoHumano(t.pedido)} ${t.respuesta ?? ""}`).includes(consulta)));

  return (
    <section aria-label="Lo que ha hecho tu equipo">
      {!de && (
        <div className="flex items-center gap-2">
          {buscando ? (
            <label className="flex h-11 flex-1 items-center gap-3"><Search className="size-4 text-muted-foreground" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setQ(""); setBuscando(false); } }} placeholder="Busca en lo que pediste y te respondieron" aria-label="Buscar" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" /></label>
          ) : (
              <DropdownMenu>
                <DropdownMenuTrigger aria-label={`De quién: ${quien ? agente(quien).nombre : "todos"}. Cambiar`} className="toque relative -ml-1 flex h-9 items-center gap-1.5 rounded-lg px-1 text-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{quien ? <><Cara id={quien} tam={20} />{agente(quien).nombre}</> : "Todos"}<ChevronDown className="size-4 text-muted-foreground" /></DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-52 rounded-xl">
                  <DropdownMenuItem onClick={() => setQuien(undefined)}>Todos</DropdownMenuItem>
                  {AGENTES.map((a) => <DropdownMenuItem key={a.id} onClick={() => setQuien(a.id)}><Cara id={a.id} tam={22} />{a.nombre}</DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>
          )}
          <button type="button" aria-label={buscando ? "Cerrar la búsqueda" : "Buscar"} onClick={() => { setQ(""); setBuscando(!buscando); }} className="toque relative ml-auto grid size-9 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">{buscando ? <X className="size-[18px]" /> : <Search className="size-[18px]" />}</button>
        </div>
      )}
      {error && !data ? <p className="py-14 text-center text-muted-foreground">{error.message}</p>
        : !lista ? <Esqueleto />
          : lista.length ? <Lista trabajos={lista} />
            : <p className="py-14 text-center text-muted-foreground">{consulta ? `Nada con “${q.trim()}”.` : elegido ? `${agente(elegido).nombre} todavía no ha hecho nada. Pídele algo.` : "Aquí verás lo que haga tu equipo."}</p>}
    </section>
  );
}
