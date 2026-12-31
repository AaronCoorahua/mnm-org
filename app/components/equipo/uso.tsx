"use client";
import { Cara } from "@/components/comun/cara";
import { Barra, Cargando, FilasCargando } from "@/components/comun/esqueleto";
import { Medidor } from "@/components/marco/uso";
import { agente } from "@/lib/agentes";
import { useUso } from "@/lib/api";
import { juntos, porciento, porGasto, vuelve, type Ventana } from "@/lib/uso";
import { cn } from "@/lib/utils";

function Limite({ titulo, v }: { titulo: string; v: Ventana }) {
  return (
    <section>
      <h2 className="font-semibold">{titulo}</h2>
      <p className="mt-1 text-4xl font-semibold tracking-tight">{porciento(juntos(v))}</p>
      <Medidor pct={juntos(v)} className="mt-3 h-2.5" />
      <p className="mt-2 text-sm text-muted-foreground">{v.renueva ? `Vuelve a cero ${vuelve(v.renueva)}` : "Nada desde que volvió a cero"}</p>
    </section>
  );
}

/** Lo que gastó un agente. La barra lo compara con el que más gastó, no con el límite: ahí casi no se vería. */
function Celda({ n, mayor }: { n: number; mayor: number }) {
  return (
    <td className="w-24 py-2.5 pl-5 align-middle tabular-nums sm:w-36">
      <span className={cn("block text-right text-sm", n ? "font-medium" : "text-muted-foreground")}>{porciento(n)}</span>
      <span aria-hidden className="mt-1 block h-1 rounded-full bg-muted">{n > 0 && <span className="block h-full min-w-1 rounded-full bg-foreground" style={{ width: `${(n / mayor) * 100}%` }} />}</span>
    </td>
  );
}

/** Cuánto del plan de Claude gastaron los agentes, juntos y cada uno. */
export function Gasto() {
  const { data, error } = useUso();
  if (!data) return error ? <p role="alert" className="py-14 text-center text-muted-foreground">{error.message}</p> : <Cargando className="mx-auto max-w-[660px] pt-8"><span className="grid gap-8 sm:grid-cols-2 sm:gap-10">{[0, 1].map((i) => <span key={i} className="h-[123px] space-y-4"><Barra className="w-40" /><Barra className="h-8 w-24" /><Barra className="h-2.5" /></span>)}</span><span className="mt-[76px] block"><FilasCargando filas={8} cara={36} className="py-2" /></span></Cargando>;
  if (!data.uso) return <p className="py-14 text-center text-balance text-muted-foreground">Todavía no hay nada medido. Aparecerá cuando un agente termine.</p>;
  const { cinco, semana } = data.uso;
  const mayor = (v: Ventana) => Math.max(...Object.values(v.agentes), 0) || 1;
  return (
    <div className="mx-auto max-w-[660px] pt-8 pb-10">
      <div className="grid gap-8 sm:grid-cols-2 sm:gap-10"><Limite titulo="Gastado del límite de 5 horas" v={cinco} /><Limite titulo="Gastado del límite de la semana" v={semana} /></div>
      <table className="mt-10 w-full">
        <thead><tr className="border-b text-sm text-muted-foreground"><th scope="col" className="pb-2 text-left font-normal">Cada uno</th><th scope="col" className="pb-2 text-right font-normal">5 horas</th><th scope="col" className="pb-2 text-right font-normal">Semana</th></tr></thead>
        <tbody>
          {porGasto(data.uso).map((id) => (
            <tr key={id}>
              <th scope="row" className="py-2 text-left font-medium"><span className="flex items-center gap-3"><Cara id={id} tam={36} />{agente(id).nombre}</span></th>
              <Celda n={cinco.agentes[id] ?? 0} mayor={mayor(cinco)} /><Celda n={semana.agentes[id] ?? 0} mayor={mayor(semana)} />
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-6 text-sm text-muted-foreground">Es aproximado y solo cuenta lo que gastan con Claude. Las barras de la lista comparan a los agentes entre sí.</p>
    </div>
  );
}
