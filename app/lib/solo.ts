/** Lo que el equipo resuelve sin que nadie lo mire: volver a intentar lo que falló, corregir lo que marcó el control y esperar cuando no hay cupo. */
import { motor } from "./motores.ts";
import { columna } from "./plan.ts";
import type { Borrador, Org, Tarea, Trabajo } from "./tipos";

const MIN = 60_000, DIA = 1440 * MIN;
/** Fallas que no son del trabajo: no hay cupo, se cerró la sesión o el programa no está. Insistir enseguida no sirve, pero más tarde sí. */
const ESPERA = /limit|quota|cupo|credit|balance|overloaded|\/login|log ?in|unauthori|\b(401|402|429|529)\b|api key|token has expired|no encuentro|no pude abrir|no tiene tu cuenta/i;
const SIN_CUPO = /limit|quota|cupo|credit|balance|\b(402|429)\b/i;
const espera = (t: Trabajo) => t.estado === "fallo" && ESPERA.test(t.error ?? "");
/** Cuánto se espera y cuántas veces se intenta, contando la primera. */
const PAUSA = 60 * MIN, UN_RATO = 10 * MIN, VECES = 2, VECES_SIN_CUPO = 6;

/** Hasta cuándo nadie empieza solo, y por qué. Si lo último que corrió solo falló por cupo o por la cuenta, lo siguiente fallaría igual. */
export function enPausa(trabajos: Trabajo[], ahora: number): { hasta: number; porque: string } | undefined {
  const u = trabajos.filter((t) => t.solo && t.estado !== "marcha" && t.estado !== "detenido").sort((a, b) => b.fin - a.fin)[0];
  return u && espera(u) && u.fin + PAUSA > ahora ? { hasta: u.fin + PAUSA, porque: SIN_CUPO.test(u.error!) ? `${motor(u.motor).nombre} se quedó sin cupo.` : u.error! } : undefined;
}

/** Lo que empezó solo, falló hace un rato y vale la pena intentar otra vez. Lo que alguien detuvo o ya leyó se queda como está. */
export function porReintentar(o: Pick<Org, "tareas">, trabajos: Trabajo[], ahora: number): { trabajo: Trabajo; tarea?: Tarea }[] {
  return trabajos.filter((t) => t.solo && t.estado === "fallo" && !t.visto && ahora - t.fin < DIA && ahora - t.fin >= (espera(t) ? PAUSA : UN_RATO) && t.intento < (espera(t) ? VECES_SIN_CUPO : VECES))
    .map((trabajo) => ({ trabajo, tarea: o.tareas.find((x) => x.trabajo === trabajo.id) }))
    .filter(({ trabajo, tarea }) => (tarea ? columna(tarea, trabajos) === "por_hacer" : trabajo.pedido.startsWith("/") && new Date(trabajo.inicio).toDateString() === new Date(ahora).toDateString()));
}

/** Lo que solo puede arreglar la persona. */
const ES_TUYO = /^(Falta tu firma|Esa empresa pidió|Ya se le escribió)/;
/** Los borradores recién hechos que no pasan el control y que quien los escribió puede arreglar. Una sola vez, y nunca uno que la persona ya tocó. */
export function porCorregir(o: Pick<Org, "bandeja">, trabajos: Trabajo[], ahora: number): { borrador: Borrador; trabajo: Trabajo; avisos: string[] }[] {
  return o.bandeja.flatMap((borrador) => {
    const avisos = (borrador.avisos ?? []).filter((a) => !ES_TUYO.test(a));
    const trabajo = trabajos.filter((t) => t.archivos.includes(`bandeja/${borrador.archivo}`)).sort((a, b) => b.fin - a.fin)[0];
    return avisos.length && trabajo?.solo && trabajo.estado === "listo" && !trabajo.corregido && ahora - trabajo.fin < DIA && Date.parse(borrador.fecha) <= trabajo.fin + 2000 ? [{ borrador, trabajo, avisos }] : [];
  });
}
