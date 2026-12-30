import { anteriores, columna, leFalta, listas, porAprobar, sumar } from "./plan.ts";
import type { Borrador, Org, Tarea, Trabajo } from "./tipos";

/** Preguntar por dónde empezar y cerrar el día se contestan en la misma pantalla de Hoy: no son algo por revisar. */
export const rutina = (t: Pick<Trabajo, "pedido">, cual = "hoy|cierre") => new RegExp(`^/(${cual})\\b`).test(t.pedido);

export type PorRevisar = { borrador?: Borrador; tarea?: Tarea; trabajo?: Trabajo };

/** Lo que muestra Hoy, cada cosa una sola vez: si un trabajo dejó un borrador, se revisa el borrador; si es de una tarea, la tarea. */
export function miDia(o: Org, trabajos: Trabajo[] = []) {
  const de = (t: Tarea) => trabajos.find((x) => x.id === t.trabajo);
  const conTarea = new Set(o.tareas.filter((t) => t.estado !== "hecho").map((t) => t.trabajo));
  const dejo = (t: Trabajo | undefined, b: Borrador) => Boolean(t?.archivos.includes(`bandeja/${b.archivo}`));
  const conBorrador = (t?: Trabajo) => o.bandeja.some((b) => dejo(t, b));
  const deAgente = o.tareas.filter((t) => t.para !== "direccion");
  const mias = o.tareas.filter((t) => t.para === "direccion" && t.estado !== "hecho" && !leFalta(t, o.tareas).length).sort((a, b) => a.fin.localeCompare(b.fin));
  const corrigiendo = (b: Borrador) => trabajos.some((t) => t.estado === "marcha" && t.pedido.includes(b.archivo));
  const revisar: PorRevisar[] = [
    ...o.bandeja.filter((b) => !corrigiendo(b)).map((b) => { const tarea = deAgente.find((t) => columna(t, trabajos) === "por_revisar" && dejo(de(t), b)); return { borrador: b, tarea, trabajo: tarea && de(tarea) }; }),
    ...deAgente.filter((t) => columna(t, trabajos) === "por_revisar" && !conBorrador(de(t))).map((t) => ({ tarea: t, trabajo: de(t) })),
    ...trabajos.filter((t) => !t.visto && !rutina(t) && !conTarea.has(t.id) && (t.estado === "fallo" || (t.estado === "listo" && !conBorrador(t)))).map((t) => ({ trabajo: t })),
  ];
  return {
    revisar,
    aprobar: o.tareas.filter((t) => porAprobar(t) && !leFalta(t, o.tareas).length),
    ahora: mias.filter((t) => t.inicio <= o.hoy),
    pronto: mias.filter((t) => t.inicio > o.hoy && t.inicio <= sumar(o.hoy, 3)),
    marcha: trabajos.filter((t) => t.estado === "marcha" && !rutina(t)),
    listas: listas(o.tareas, o.hoy, trabajos),
    fallidas: deAgente.filter((t) => t.trabajo && columna(t, trabajos) === "por_hacer"),
    sigue: deAgente.filter((t) => t.estado === "por_hacer" && !t.trabajo && t.inicio > o.hoy).sort((a, b) => a.inicio.localeCompare(b.inicio))[0] as Tarea | undefined,
  };
}

/** Lo que suele tardar un pedido parecido, en milisegundos: el del medio de los anteriores. */
export function suele(trabajos: Trabajo[], parecido: (t: Trabajo) => boolean): number | undefined {
  const ms = trabajos.filter((t) => t.estado === "listo" && t.fin > t.inicio && parecido(t)).map((t) => t.fin - t.inicio).sort((a, b) => a - b);
  return ms[Math.floor(ms.length / 2)];
}

/** Las tareas que pueden empezar sin que nadie toque nada: ya les toca, y lo que va antes está hecho o lo terminó otro agente sin dejar un texto por aprobar. */
export function solas(o: Org, trabajos: Trabajo[] = []): Tarea[] {
  const termino = (t: Tarea) => t.estado === "hecho" || (t.para !== "direccion" && columna(t, trabajos) === "por_revisar" && !o.bandeja.some((b) => trabajos.find((x) => x.id === t.trabajo)?.archivos.includes(`bandeja/${b.archivo}`)));
  return o.tareas.filter((t) => t.para !== "direccion" && !porAprobar(t) && t.estado === "por_hacer" && !t.trabajo && t.inicio <= o.hoy && anteriores(t, o.tareas).every(termino));
}
