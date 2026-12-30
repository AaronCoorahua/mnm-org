import { dia } from "./frases.ts";
import { columna, diaSemana, entre, sumar } from "./plan.ts";
import type { Borrador, Pieza, Tarea, Trabajo } from "./tipos";

export const FORMATO: Record<Pieza["formato"], string> = { publicacion: "Publicación", video: "Video" };
/** El día que cuenta: el que salió o el que va a salir. */
export const cuando = (p: Pieza) => p.publicado || p.fecha;
export const borradorDe = (p: Pieza, bandeja: Borrador[]) => bandeja.find((b) => b.datos.pieza === p.id);

/** El calendario por semanas, de lunes a domingo: primero esta y las que vienen, y al final las que ya pasaron. Una pieza que se quedó sin publicar cuenta en esta. */
export function porSemana(piezas: Pieza[], hoy: string): { lunes: string; piezas: Pieza[] }[] {
  const lunesDe = (f: string) => sumar(f, -diaSemana(f)), este = lunesDe(hoy);
  const semanas = new Map<string, Pieza[]>([[este, []]]);
  for (const p of piezas) {
    if ((p.estado !== "en_plan" && p.estado !== "publicado") || !cuando(p)) continue;
    const l = lunesDe(cuando(p)), k = p.estado === "en_plan" && l < este ? este : l;
    semanas.set(k, [...(semanas.get(k) ?? []), p]);
  }
  const s = [...semanas].map(([lunes, ps]) => ({ lunes, piezas: ps.sort((a, b) => cuando(a).localeCompare(cuando(b)) || Number(a.id) - Number(b.id)) }));
  return [...s.filter((x) => x.lunes >= este).sort((a, b) => a.lunes.localeCompare(b.lunes)), ...s.filter((x) => x.lunes < este).sort((a, b) => b.lunes.localeCompare(a.lunes))];
}

export type Avance = "publicado" | "falta_contar" | "lista" | "atrasada" | "en_marcha" | "por_empezar";
/** En qué va una pieza. Dos días después de salir ya se le puede preguntar a la gente cómo le fue. */
export function avance(p: Pieza, x: { tareas: Tarea[]; trabajos?: Trabajo[]; bandeja: Borrador[]; hoy: string }): Avance {
  if (p.estado === "publicado") return !p.resultado && p.publicado && entre(p.publicado, x.hoy) >= 2 ? "falta_contar" : "publicado";
  if (borradorDe(p, x.bandeja)) return "lista";
  const t = x.tareas.find((y) => y.id === p.tarea);
  if (t && columna(t, x.trabajos) === "en_marcha") return "en_marcha";
  return p.fecha < x.hoy ? "atrasada" : "por_empezar";
}

/** Cómo se llama un texto por revisar: su asunto o, si es de una pieza del calendario, el gancho. */
export const nombreDe = (b: Borrador, piezas: Pieza[]) => b.datos.asunto || piezas.find((p) => p.id === b.datos.pieza)?.gancho;
/** Cuándo le toca salir a un texto de la bandeja, o nada si no es del calendario. */
export function salePieza(b: Borrador, piezas: Pieza[], hoy: string): string | undefined {
  const f = piezas.find((p) => p.id === b.datos.pieza)?.fecha;
  if (!f || f <= hoy) return f && "Publícalo hoy";
  const d = dia(f, new Date(`${hoy}T12:00:00`).getTime()).toLowerCase();
  return `Sale ${d === "mañana" ? d : `el ${d}`}`;
}
