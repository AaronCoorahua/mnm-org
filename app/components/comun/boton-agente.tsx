import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import type { AgenteId } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { Cara } from "./cara";

/** Un botón con cara pone a trabajar a un agente y gasta de tu cuenta. Uno sin cara es de la app: inmediato y sin costo. Es la única señal, así que no se rompe en ninguna pantalla. */
export function BotonAgente({ quien, className, children, ...p }: { quien: AgenteId | AgenteId[] } & ComponentProps<typeof Button>) {
  return (
    <Button type="button" size="lg" variant="outline" className={cn("rounded-full pr-4 pl-1.5", className)} {...p}>
      <span className="flex -space-x-2">{[...new Set([quien].flat())].slice(0, 4).map((q) => <Cara key={q} id={q} tam={24} className="rounded-full ring-2 ring-background" />)}</span>
      {children}
    </Button>
  );
}
