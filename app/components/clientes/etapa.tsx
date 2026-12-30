"use client";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { escribirCliente } from "@/lib/api";
import { etapa } from "@/lib/frases";
import type { Cliente } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** De gris a verde: cuanto más cerca de comprar, más vivo. */
const COLOR: Record<string, string> = { por_investigar: "#A1A1AA", por_escribir: "#71717A", contactado: "#2E90FA", conversacion: "#6172F3", demo: "#7A5AF8", piloto: "#F79009", cliente: "#12B76A", perdido: "#D92D20", no_contactar: "#D92D20" };
export const Punto = ({ de }: { de: string }) => <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: COLOR[de] ?? COLOR.por_investigar }} />;

export const cambiar = (a: Cliente, datos: Partial<Cliente>) => escribirCliente({ accion: "cambia", id: a.id, datos }).then(() => true, (e: Error) => { toast.error(e.message); return false; });
/** Al cambiar la etapa queda anotado solo en su historial. Cerrar un cliente le quita el próximo paso: deshacer también lo devuelve. */
export function mover(a: Cliente, e: string) {
  if (e === a.etapa) return;
  void cambiar(a, { etapa: e }).then((bien) => bien && toast(`${a.empresa}: ${etapa(e)}`, { action: { label: "Deshacer", onClick: () => void cambiar(a, { etapa: a.etapa, proximo_paso: a.proximo_paso, fecha_proximo: a.fecha_proximo }) } }));
}

/** En qué va un cliente. Al tocarla se cambia. `suelta`: sin fondo, para una lista donde todas la llevan. */
export function Etapa({ cliente: a, etapas, alMover = mover, suelta }: { cliente: Cliente; etapas: string[]; alMover?: typeof mover; suelta?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`Etapa: ${etapa(a.etapa)}`} onClick={(e) => e.stopPropagation()} className={cn("toque relative inline-flex h-8 max-w-full items-center gap-2 rounded-full pr-2 pl-3 text-sm outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring", suelta ? "z-10 -ml-3" : "bg-muted font-medium")}><Punto de={a.etapa} /><span className="truncate">{etapa(a.etapa)}</span><ChevronDown className="size-3.5 shrink-0 text-muted-foreground" /></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 rounded-xl" onClick={(e) => e.stopPropagation()}>{etapas.map((e) => <DropdownMenuItem key={e} disabled={e === a.etapa} onClick={() => alMover(a, e)}><Punto de={e} />{etapa(e)}</DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>
  );
}
