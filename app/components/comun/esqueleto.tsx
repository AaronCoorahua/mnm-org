import { cn } from "@/lib/utils";

export const Barra = ({ className }: { className?: string }) => <span className={cn("block h-3.5 rounded-full bg-muted", className)} />;

/** Lo que se ve mientras llegan los datos: la forma de lo que viene, quieta. Si llegan antes de 300 ms no se ve nada, solo se guarda el lugar. */
export function Cargando({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div role="status" className={cn("espera", className)}><span className="sr-only">Cargando</span>{children}</div>;
}

/** Filas con su cara, su título y lo que va debajo, del mismo alto que las de verdad. */
export function FilasCargando({ filas = 4, cara = 44, className }: { filas?: number; cara?: number; className?: string }) {
  return Array.from({ length: filas }, (_, i) => (
    <span key={i} className={cn("flex items-center gap-4 py-3", className)}>
      <span className="shrink-0 rounded-full bg-muted" style={{ width: cara, height: cara }} />
      <span className="flex-1 space-y-2.5"><Barra className={i % 2 ? "w-1/2" : "w-2/3"} /><Barra className="h-3 w-1/3" /></span>
    </span>
  ));
}

/** Un texto largo que todavía no llega. */
export const TextoCargando = ({ className }: { className?: string }) => <Cargando className={cn("space-y-3.5", className)}><Barra /><Barra className="w-11/12" /><Barra className="w-full" /><Barra className="w-3/5" /></Cargando>;
