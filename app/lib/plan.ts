import type { EstadoTarea, Pase, Persona, Tarea, Trabajo } from "./tipos";

export const COLUMNAS: { id: EstadoTarea; texto: string }[] = [
  { id: "por_hacer", texto: "Por hacer" }, { id: "en_marcha", texto: "En marcha" }, { id: "por_revisar", texto: "Para que lo revises" }, { id: "hecho", texto: "Hecho" },
];

type Avance = Pick<Trabajo, "id" | "estado">;
/** Dónde va una tarea. Si la tiene un agente, lo dice su trabajo y no hace falta moverla a mano. */
export function columna(t: Tarea, trabajos: Avance[] = []): EstadoTarea {
  if (t.estado !== "en_marcha" || !t.trabajo) return t.estado;
  const e = trabajos.find((x) => x.id === t.trabajo)?.estado;
  return e === "listo" ? "por_revisar" : e === "fallo" || e === "detenido" ? "por_hacer" : "en_marcha";
}

export const anteriores = (t: Tarea, todas: Tarea[]) => t.despues_de.split(",").flatMap((id) => todas.find((x) => x.id === id) ?? []);
/** Lo que falta terminar antes de poder empezarla. */
export const leFalta = (t: Tarea, todas: Tarea[]) => anteriores(t, todas).filter((x) => x.estado !== "hecho");
/** Lo que puede seguir cuando esa termina. */
export const despierta = (id: string, todas: Tarea[], hoy: string) => {
  const luego = todas.map((t) => (t.id === id ? { ...t, estado: "hecho" as const } : t));
  return luego.filter((t) => t.estado === "por_hacer" && !t.trabajo && t.despues_de.split(",").includes(id) && (t.fija !== "si" || t.inicio <= hoy) && !leFalta(t, luego).length);
};
/** Lo que otro agente le pide al Editor no empieza hasta que lo apruebes: ellos leen páginas y correos de afuera, y el Editor cambia esta app. Quién la pide lo comprueba scripts/datos.py. */
export const porAprobar = (t: Tarea) => t.para === "editor" && t.pide !== "direccion" && t.estado === "por_hacer" && !t.trabajo;
/** Las de los agentes que ya tocan y no esperan a nadie. */
export const listas = (todas: Tarea[], hoy: string, trabajos: Avance[] = []) => todas.filter((t) => t.para !== "direccion" && !porAprobar(t) && columna(t, trabajos) === "por_hacer" && !t.trabajo && t.inicio <= hoy && !leFalta(t, todas).length);

// ── días ──────────────────────────────────────────────────────────────
// Las fechas son “2027-01-05”, sin hora: se cuentan en UTC para que ningún cambio de horario mueva un día.
const DIA = 86_400_000;
const n = (f: string) => Date.parse(`${f}T00:00:00Z`) / DIA;
export const sumar = (f: string, dias: number) => new Date((n(f) + dias) * DIA).toISOString().slice(0, 10);
export const entre = (a: string, b: string) => n(b) - n(a);
/** 0 es lunes. */
export const diaSemana = (f: string) => (new Date(n(f) * DIA).getUTCDay() + 6) % 7;
/** De un lunes a un domingo, con lugar para todas las tareas y al menos cuatro semanas. */
export function rango(ts: Tarea[], hoy: string) {
  const desde = [hoy, ...ts.map((t) => t.inicio)].sort()[0], hasta = [sumar(hoy, 27), ...ts.map((t) => t.fin)].sort().at(-1)!;
  const lunes = sumar(desde, -diaSemana(desde)), domingo = sumar(hasta, 6 - diaSemana(hasta));
  return Array.from({ length: entre(lunes, domingo) + 1 }, (_, i) => sumar(lunes, i));
}

// ── quién le pasa qué a quién ─────────────────────────────────────────
const CARPETA: Record<string, Persona> = { ventas: "ventas", growth: "growth", videos: "video", finanzas: "finanzas", operaciones: "operaciones", producto: "producto" };
const BORRADOR: [RegExp, Persona][] = [[/-(correo|mensaje|propuesta)/, "ventas"], [/-publicacion/, "growth"], [/-soporte/, "operaciones"]];
/** De quién es un archivo de la organización, o undefined si es de todos. */
export function duenio(ruta: string): Persona | undefined {
  const [c, ...resto] = ruta.split("/");
  if (c === "bandeja") return BORRADOR.find(([r]) => r.test(ruta))?.[1];
  if (c === "semanas") return CARPETA[resto.at(-1)?.replace(/\.md$/, "") ?? ""] ?? "manu";
  return CARPETA[c];
}
/** Un mismo archivo pasado diez veces en un día es un solo pase: queda el último. */
export function sinRepetir(ps: Pase[]): Pase[] {
  const vistos = new Set<string>();
  return [...ps].sort((a, b) => b.t - a.t).filter((p) => { const k = `${p.de}|${p.a}|${p.que}|${new Date(p.t).toDateString()}`; return !vistos.has(k) && vistos.add(k); });
}
