"use client";
import { ArrowLeft } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";

type Hoja = { id: number; cuerpo: React.ReactNode };
type Lugar = { hojas: Hoja[]; /** Lo muestra dentro del panel que ya está abierto. Devuelve false si no hay ninguno. */ poner: (cuerpo: React.ReactNode) => boolean; quitar: () => void; ocupar: () => () => void };
const Contexto = createContext<Lugar>({ hojas: [], poner: () => false, quitar: () => {}, ocupar: () => () => {} });
export const usePanel = () => useContext(Contexto);

const caja = () => document.querySelector<HTMLElement>('[data-slot="sheet-content"]');
/** Cuando React ya cambió lo de adentro: se baja hasta donde toca y el teclado sigue en el panel. */
const acomodar = (alto: number) => requestAnimationFrame(() => { const c = caja(); if (!c) return; c.scrollTop = alto; if (!c.contains(document.activeElement)) c.focus({ preventScroll: true }); });

/** Un solo panel a la vez: lo que se abre desde uno ocupa su lugar, con “Volver”, en vez de ponerse encima. */
export function Paneles({ children }: { children: React.ReactNode }) {
  const [hojas, setHojas] = useState<Hoja[]>([]);
  const abiertos = useRef(0), siguiente = useRef(0), altos = useRef<number[]>([]); // Hasta dónde se había bajado antes de abrir cada una.
  const fijo = useMemo(() => ({
    poner: (cuerpo: React.ReactNode) => {
      if (!abiertos.current) return false;
      altos.current.push(caja()?.scrollTop ?? 0);
      const hoja = { id: ++siguiente.current, cuerpo };
      setHojas((v) => [...v, hoja]);
      acomodar(0);
      return true;
    },
    ocupar: () => { abiertos.current++; return () => { abiertos.current--; altos.current = []; setHojas([]); }; },
    quitar: () => { acomodar(altos.current.pop() ?? 0); setHojas((v) => v.slice(0, -1)); },
  }), []);
  return <Contexto.Provider value={{ ...fijo, hojas }}>{children}</Contexto.Provider>;
}

/** El panel lateral de toda la app. `clave` cambia cuando lo de adentro es otra cosa: lo que se abrió desde lo anterior se cierra. */
export function Panel({ abierto, alCerrar, clave, children }: { abierto: boolean; alCerrar: () => void; clave?: string; children: React.ReactNode }) {
  const { hojas, quitar, ocupar } = usePanel();
  const encima = hojas.at(-1);
  useEffect(() => (abierto ? ocupar() : undefined), [abierto, clave, ocupar]);
  return (
    <Sheet open={abierto} onOpenChange={(si, e) => { if (si) return; if (encima && e.reason === "escape-key") quitar(); else alCerrar(); }}>
      <SheetContent className="gap-0 overflow-y-auto p-6 text-base data-[side=right]:w-full sm:p-8 data-[side=right]:sm:max-w-xl">
        {encima && (
          <div key={encima.id}>
            <button type="button" onClick={quitar} className="toque relative -ml-2 mb-4 flex h-9 items-center gap-1.5 rounded-full pr-3 pl-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="size-4" />Volver</button>
            {encima.cuerpo}
          </div>
        )}
        {/* Lo de abajo no se desmonta: lo que se estaba escribiendo sigue ahí al volver. */}
        <div hidden={Boolean(encima)} className="contents">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
