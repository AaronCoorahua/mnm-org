"use client";
import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cambiarModelo, useMotores, useOrg } from "@/lib/api";
import { nombreModelo } from "@/lib/frases";
import { MODELOS } from "@/lib/modelos";
import { motor } from "@/lib/motores";
import type { AgenteId } from "@/lib/tipos";

/** Con qué trabaja un agente: un modelo de Claude u otro programa de los que hay en el equipo. Se cambia aquí y vale desde su próximo trabajo. */
export function Modelo({ id }: { id: AgenteId }) {
  const { data } = useOrg();
  const [guardando, setGuardando] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const { data: hay } = useMotores(abierto);
  const actual = data?.modelos[id];
  if (!actual) return <span aria-hidden className="mt-1.5 block h-8" />; // Guarda su lugar: nada se mueve cuando llega.
  const elegir = (m: string) => {
    if (m === actual) return;
    setGuardando(true);
    cambiarModelo(id, m).catch((e: Error) => void toast.error(e.message)).finally(() => setGuardando(false));
  };
  const otros = hay?.filter((m) => m.id !== "claude" && m.instalado && !m.motivo) ?? [];
  const opciones = [...(hay && !hay[0].instalado ? [] : MODELOS), ...otros.map((m) => ({ id: m.id, dice: `${motor(m.id).cuenta}. ${m.modelo || "Con el modelo que tengas puesto"}.` }))];
  return (
    <DropdownMenu onOpenChange={setAbierto}>
      <DropdownMenuTrigger disabled={guardando} aria-label={`Usa ${nombreModelo(actual)}. Cambiar`} className="toque relative mt-1.5 -ml-2.5 flex h-8 w-fit items-center gap-1 rounded-full px-2.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">Usa {nombreModelo(actual)}<ChevronDown className="size-4" /></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80 max-w-[calc(100vw-2rem)] rounded-xl">
        {opciones.map((m) => (
          <DropdownMenuItem key={m.id} onClick={() => elegir(m.id)} className="items-start gap-3">
            <Check className={m.id === actual ? "mt-0.5 size-4" : "invisible mt-0.5 size-4"} />
            <span><span className="block font-medium">{nombreModelo(m.id)}</span><span className="block text-sm text-muted-foreground">{m.dice}</span></span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
