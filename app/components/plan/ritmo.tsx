import { Barra } from "@/components/comun/esqueleto";
import type { Ritmo as Dato } from "@/lib/tipos";
import { cn } from "@/lib/utils";

const rejilla = "grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4";
/** Su lugar mientras llega. Va dentro de `Cargando`. */
export const RitmoCargando = ({ className }: { className?: string }) => <span className={cn(rejilla, className)}>{[0, 1, 2, 3].map((i) => <span key={i} className="h-16"><Barra className="h-1" /><Barra className="mt-4 h-4 w-14" /><Barra className="mt-3 h-3 w-24" /></span>)}</span>;

/** Cómo va la semana contra lo que nos propusimos, de un vistazo. */
export function Ritmo({ datos, className }: { datos: Dato[]; className?: string }) {
  if (!datos.length) return null;
  return (
    <dl aria-label="Esta semana" className={cn(rejilla, className)}>
      {datos.map((r) => (
        <div key={r.que} className="flex flex-col-reverse justify-end gap-1">
          <dt className="text-sm text-muted-foreground">{r.que}</dt>
          <dd className="space-y-2"><span aria-hidden className="block h-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-foreground transition-[width] duration-500" style={{ width: `${Math.min(100, (r.van / r.meta) * 100)}%` }} /></span><span><span className="text-lg font-semibold tabular-nums">{r.van}</span><span className="text-muted-foreground"> de {r.meta}</span></span></dd>
        </div>
      ))}
    </dl>
  );
}
