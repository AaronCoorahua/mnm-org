import { CERRADAS } from "./clientes.ts";
import type { AgenteId, Org } from "./tipos";

export type Horario = { activa: boolean; dias: number[]; hora: string };
export type Rutina = Horario & {
  id: string; agente: AgenteId; nombre: string; que: string; pedido: string;
  /** Espera a que no haya otra corriendo: resume lo que dejaron las demás. */ alFinal?: boolean;
  /** Por qué hoy no vale la pena, o nada si conviene. Se mira antes de lanzar a Claude, así que saltarla no gasta. */ sobra?: (o: Org, porRevisar: number) => string | undefined;
};
export type Ajustes = { activo: boolean; desde: number; tope: number; rutinas: Record<string, Partial<Horario> & { desde?: number }> };
export type Ultima = { cuando: number; trabajo?: string; salto?: string };
/** Lo que ve la persona de cada una. */
export type RutinaVista = Omit<Rutina, "sobra" | "alFinal" | "pedido"> & { ultima?: Ultima; sigue?: number };
export type Automatico = { /** Nadie empieza solo hasta esa hora, y por qué. */ pausa?: { hasta: number; porque: string }; activo: boolean; tope: number; usados: number; /** Solo en Windows. */ conWindows?: boolean; rutinas: RutinaVista[] };

const LABORABLES = [1, 2, 3, 4, 5];
/** Con tantas cosas esperándote, nadie propone más. */
const MUCHO = 10;
const nombra = (texto: string, empresa: string) => texto.toLowerCase().includes(empresa.toLowerCase());

/** Los clientes a los que hoy les toca algo y nadie lo tiene preparado todavía. */
export const sinAtender = (o: Org) => o.embudo.filter((a) => a.fecha_proximo && a.fecha_proximo <= o.hoy && !CERRADAS.includes(a.etapa)
  && !o.bandeja.some((b) => nombra(b.datos.empresa ?? "", a.empresa)) && !o.tareas.some((t) => t.estado !== "hecho" && nombra(`${t.tarea} ${t.pedido}`, a.empresa)));

/** Con un solo cambio no se sabe si es costumbre o casualidad: se espera a que haya tres, o a que el más viejo lleve tres días. */
export function sobraAprender(fechas: string[], hoy: string): string | undefined {
  if (!fechas.length) return "No corregiste nada nuevo";
  const dias = (Date.parse(hoy) - Date.parse([...fechas].sort()[0])) / 86_400_000;
  return fechas.length >= 3 || dias >= 3 ? undefined : "Todavía hay poco de qué aprender";
}

/** 1 es lunes y 7 domingo. Los días y la hora se cambian en la app; el resto, aquí. */
export const RUTINAS: Rutina[] = [
  { id: "semana", agente: "manu", nombre: "Planear la semana", que: "Junta a todos, revisa cómo les fue y ordena las tareas de cada día.", pedido: "/semana", activa: true, dias: [1], hora: "07:00" },
  { id: "repaso", agente: "manu", nombre: "Repasar cómo va el equipo", que: "Mira la meta y el plan, destraba lo que se paró y da trabajo a quien no tiene.", pedido: "/repaso", activa: true, dias: [2, 3, 4, 5], hora: "07:10", sobra: (o, n) => { const hoy = o.tareas.filter((t) => t.para !== "direccion" && t.estado === "por_hacer" && t.inicio <= o.hoy).length; return n >= MUCHO ? `Tienes ${n} cosas por revisar: primero esas` : hoy >= 3 ? `Ya hay ${hoy} tareas para hoy` : undefined; } },
  { id: "aprender", agente: "manu", nombre: "Aprender de tus correcciones", que: "Lee lo que cambiaste, pediste cambiar o descartaste, y lo convierte en lecciones cortas para cada agente.", pedido: "/aprender", activa: true, dias: LABORABLES, hora: "07:05", sobra: (o) => sobraAprender(o.porAprender ?? [], o.hoy) },
  { id: "radar", agente: "growth", nombre: "Buscar novedades e ideas", que: "Mira normas, noticias y a la competencia, y te propone como máximo tres cosas que valgan la pena.", pedido: "/radar", activa: true, dias: LABORABLES, hora: "07:15", sobra: (_, n) => (n < MUCHO ? undefined : `Tienes ${n} cosas por revisar: primero esas`) },
  { id: "seguimiento", agente: "ventas", nombre: "Dar seguimiento a los clientes", que: "Prepara lo que toca con cada cliente que tiene un paso para hoy.", pedido: "/seguimiento", activa: true, dias: LABORABLES, hora: "07:20", sobra: (o) => (sinAtender(o).length ? undefined : "Ningún cliente lo necesitaba") },
  { id: "prospectar", agente: "ventas", nombre: "Buscar clientes nuevos", que: "Suma ocho posibles clientes con una razón concreta para hablarles.", pedido: "/prospectar 8", activa: true, dias: [3], hora: "07:30", sobra: (o) => { const n = o.embudo.filter((a) => a.etapa === "por_investigar" || a.etapa === "por_escribir").length; return n < 16 ? undefined : `Ya hay ${n} esperando que les escribas`; } },
  { id: "competencia", agente: "growth", nombre: "Revisar a la competencia", que: "Qué publicaron y qué cambiaron las empresas parecidas.", pedido: "/competencia", activa: true, dias: [4], hora: "07:30" },
  { id: "calendario", agente: "growth", nombre: "Llenar el calendario de contenido", que: "Pone las publicaciones y los videos que faltan de las próximas dos semanas, con su gancho y su referencia.", pedido: "/calendario", activa: true, dias: [5], hora: "07:40" },
  { id: "contactos", agente: "ventas", nombre: "Repartir a quién escribirle", que: "Decide a qué clientes se les escribe la semana que viene, qué día y por dónde.", pedido: "/contactos", activa: true, dias: [5], hora: "07:50" },
  { id: "hoy", agente: "manu", nombre: "Resumen de la mañana", que: "Por dónde empezar, ya contestado cuando abras la app.", pedido: "/hoy", activa: false, dias: LABORABLES, hora: "08:00", alFinal: true },
];

/** Un trabajo que empezó solo no pasa de aquí: si se traba, no gasta toda la mañana. */
export const MAX_MINUTOS = 25;

const DIA = 86_400_000;
const alas = (d: Date, hora: string) => { const [h, m] = hora.split(":").map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime(); };
const semana = (d: Date) => d.getDay() || 7;

/** ¿Le toca correr? Lo de cada día solo vale ese día; lo semanal que se perdió con el equipo apagado se recupera al abrir. */
export function toca(r: Horario, ultima: number, ahora: Date): boolean {
  if (!r.activa) return false;
  for (let i = 0; i < 6; i++) {
    const d = new Date(ahora.getTime() - i * DIA), t = alas(d, r.hora);
    if (!r.dias.includes(semana(d)) || t > ahora.getTime()) continue;
    return ultima < t && (i === 0 || r.dias.length <= 2);
  }
  return false;
}

/** Cuándo corre la próxima vez. */
export function proxima(r: Horario, ahora: Date): number | undefined {
  if (!r.activa) return undefined;
  for (let i = 0; i < 8; i++) {
    const d = new Date(ahora.getTime() + i * DIA), t = alas(d, r.hora);
    if (r.dias.includes(semana(d)) && t > ahora.getTime()) return t;
  }
}

const NOMBRES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
/** [1,2,3,4,5] → “De lunes a viernes”. */
export function cuandoCorre(dias: number[]): string {
  const d = [...dias].sort((a, b) => a - b).join("");
  if (d === "1234567") return "Todos los días";
  if (d === "12345") return "De lunes a viernes";
  const n = [...d].map((x) => NOMBRES[Number(x) - 1]);
  return n.length ? `Los ${n.length > 1 ? `${n.slice(0, -1).join(", ")} y ` : ""}${n.at(-1)}` : "Ningún día";
}
