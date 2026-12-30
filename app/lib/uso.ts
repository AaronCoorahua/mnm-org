/**
 * Cuánto del plan de Claude gastó cada agente. Puro: recibe datos y devuelve cuentas.
 * Claude solo da el total del plan. La parte de cada agente se estima según lo que costó cada respuesta en este equipo.
 */
import { AGENTES } from "./agentes.ts";
import type { AgenteId } from "./tipos.ts";

/** Qué parte del límite, de 0 a 100, gastó cada agente. */
export type Ventana = { renueva?: number; agentes: Partial<Record<AgenteId, number>> };
export type Uso = { t: number; cinco: Ventana; semana: Ventana };
/** Una respuesta de Claude. Sin `quien`, no fue de un agente de esta app. */
export type Gasto = { t: number; costo: number; quien?: AgenteId };

const HORA = 3_600_000;
export const DURA = { cinco: 5 * HORA, semana: 7 * 24 * HORA };

/** Dólares por millón de tokens: lo que entra, lo que sale y lo que relee de la memoria. Solo pesan un modelo contra otro: con el plan no se paga por esto. */
const PRECIOS: [RegExp, number, number, number][] = [
  [/fable-5-2/, 8, 40, 0.2], [/fable/, 10, 50, 1], [/opus/, 4, 20, 0.2], [/sonnet/, 2, 10, 0.1], [/haiku/, 0.1, 0.5, 0.01],
];
type Tokens = { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number; cache_creation?: { ephemeral_1h_input_tokens?: number } };
export function costoDe(modelo: string, u: Tokens): number {
  const [, entra, sale, relee] = PRECIOS.find(([m]) => m.test(modelo)) ?? PRECIOS[2];
  const larga = u.cache_creation?.ephemeral_1h_input_tokens ?? 0, corta = (u.cache_creation_input_tokens ?? 0) - larga;
  return ((u.input_tokens ?? 0) * entra + (u.output_tokens ?? 0) * sale + (u.cache_read_input_tokens ?? 0) * relee + larga * entra * 2 + corta * entra * 1.25) / 1e6;
}

type Limite = { utilization?: number | null; resets_at?: string | null } | null;
type Guardado = { fetchedAtMs?: number; utilization?: { five_hour?: Limite; seven_day?: Limite; seven_day_breakdown?: { rows?: { key: string; percent: number }[] } | null } };

/** Junta lo que Claude dice del plan con lo que costó cada respuesta en este equipo. Sin datos de Claude no hay nada que mostrar. */
export function usoDe(guardado: Guardado | undefined, gastos: Gasto[], ahora = Date.now()): Uso | null {
  const u = guardado?.utilization;
  if (!guardado?.fetchedAtMs || typeof u?.five_hour?.utilization !== "number" || typeof u.seven_day?.utilization !== "number") return null;
  // De la semana, Claude dice cuánto fue de Claude Code y cuánto del chat. De las 5 horas no lo dice.
  const code = u.seven_day_breakdown?.rows?.find((r) => r.key === "claude_code")?.percent ?? 100;
  const ventana = (l: NonNullable<Limite>, dura: number, parte: number): Ventana => {
    const renueva = Date.parse(l.resets_at ?? "") || undefined;
    if (renueva && renueva <= ahora) return { agentes: {} };
    const desde = (renueva ?? ahora) - dura, pct = l.utilization ?? 0;
    const suyos = gastos.filter((g) => g.t >= desde), total = suyos.reduce((s, g) => s + g.costo, 0);
    const agentes: Ventana["agentes"] = {};
    if (total) for (const g of suyos) if (g.quien) agentes[g.quien] = (agentes[g.quien] ?? 0) + (g.costo / total) * pct * parte;
    return { renueva, agentes };
  };
  return { t: guardado.fetchedAtMs, cinco: ventana(u.five_hour, DURA.cinco, 1), semana: ventana(u.seven_day, DURA.semana, code / 100) };
}

/** Lo medido sirve hasta que el plazo se renueva; desde ahí, los agentes no han gastado nada. */
export const alDia = (u: Uso, ahora = Date.now()): Uso => { const v = (x: Ventana): Ventana => (x.renueva && x.renueva <= ahora ? { agentes: {} } : x); return { ...u, cinco: v(u.cinco), semana: v(u.semana) }; };

export const juntos = (v: Ventana) => Object.values(v.agentes).reduce((s, n) => s + n, 0);
/** Los agentes, primero el que más gastó en la semana. */
export const porGasto = (u: Uso) => AGENTES.map((a) => a.id).sort((a, b) => (u.semana.agentes[b] ?? 0) - (u.semana.agentes[a] ?? 0));
/** “18%”, “2.4%”, “<0.1%”. */
export const porciento = (n: number) => (n > 0 && n < 0.1 ? "<0.1%" : `${n.toLocaleString("es-PE", { maximumFractionDigits: 1 })}%`);
/** Cuándo vuelve a cero: “hoy a las 6:50”, “el jueves a las 15:00”. */
export function vuelve(t: number, ahora = Date.now()): string {
  const d = new Date(t), hora = `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`, hoy = new Date(ahora).toDateString() === d.toDateString();
  return `${hoy ? "hoy" : `el ${d.toLocaleDateString("es-PE", { weekday: "long" })}`} a ${d.getHours() === 1 ? "la" : "las"} ${hora}`;
}
