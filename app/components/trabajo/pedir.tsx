"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { toast } from "sonner";
import { usePanel } from "@/components/comun/panel";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { agente } from "@/lib/agentes";
import type { AgenteId } from "@/lib/tipos";
import { Redactor } from "./redactor";

/** Empezó en otra pantalla: se dice quién y se ofrece ir a verlo. */
export const avisarQueEmpezo = (quien: AgenteId, ver: () => void) => toast(`${agente(quien).nombre} ya está en eso`, { action: { label: "Ver", onClick: ver } });

type Inicial = { comando?: string; texto?: string; agente?: AgenteId };
const Contexto = createContext<(i?: Inicial) => void>(() => {});
/** Abre el cuadro donde se le pide algo a un agente, desde cualquier pantalla y con lo que ya se sepa escrito. Con un panel abierto, ahí mismo. */
export const usePedir = () => useContext(Contexto);

export function Pedir({ children }: { children: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const [inicial, setInicial] = useState<Inicial & { vez: number }>({ vez: 0 });
  const router = useRouter();
  const panel = usePanel();
  const titulo = (i: Inicial) => (i.agente ? `Pídele algo a ${agente(i.agente).nombre}` : "¿Qué necesitas?");
  const mandado = (cerrar: () => void) => (id: string, quien: AgenteId) => { cerrar(); avisarQueEmpezo(quien, () => router.push(`/t/${id}`)); };
  const abrir = (i: Inicial = {}) => {
    if (panel.poner(<><h2 className="mb-5 text-lg font-semibold">{titulo(i)}</h2><Redactor enfocar agente={i.agente} inicial={i} alMandar={mandado(panel.quitar)} /></>)) return;
    setInicial((v) => ({ ...i, vez: v.vez + 1 })); setAbierto(true);
  };
  return (
    <Contexto.Provider value={abrir}>
      {children}
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="max-h-[88dvh] gap-5 overflow-y-auto rounded-3xl p-6 text-base sm:max-w-xl">
          <DialogTitle className="pr-8 text-lg font-semibold">{titulo(inicial)}</DialogTitle>
          <Redactor key={inicial.vez} enfocar agente={inicial.agente} inicial={inicial} alMandar={mandado(() => setAbierto(false))} />
        </DialogContent>
      </Dialog>
    </Contexto.Provider>
  );
}
