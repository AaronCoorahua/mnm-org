import type { Actividad, Cliente, Org } from "./tipos";

export const CERRADAS = ["perdido", "no_contactar"];
export const abierta = (a: Cliente) => !CERRADAS.includes(a.etapa);
/** Desde la primera vez hasta que compra se enfría si nadie habla en este tiempo. */
const SILENCIO = 14;

export const suya = (o: Pick<Org, "actividad">, a: Cliente) => o.actividad.filter((x) => x.cliente === a.id);

/** La última vez que hubo algo con ellos. Las notas y los cambios de etapa no cuentan: son nuestros. */
export function ultimoContacto(a: Cliente, actividad: Actividad[]): string {
  return actividad.filter((x) => x.cliente === a.id && x.tipo !== "nota" && x.tipo !== "etapa").reduce((u, x) => (x.fecha > u ? x.fecha : u), a.ultimo_contacto);
}

/** Por qué este cliente se puede estar perdiendo, o nada si va bien. */
export function descuido(a: Cliente, actividad: Actividad[], hoy: string): string | undefined {
  if (!abierta(a) || a.etapa === "cliente") return undefined;
  if (!a.proximo_paso) return "Sin próximo paso";
  if (!a.fecha_proximo) return "Sin fecha";
  if (a.fecha_proximo < hoy) return "Se pasó la fecha";
  const u = ultimoContacto(a, actividad), dias = u ? Math.round((Date.parse(hoy) - Date.parse(u)) / 86_400_000) : 0;
  return dias > SILENCIO ? `${dias} días en silencio` : undefined;
}

export type Orden = "empresa" | "etapa" | "fecha" | "contacto" | "prioridad";
const PESO: Record<string, number> = { alta: 0, media: 1, baja: 2 };
/** Lo que toca primero, arriba. Las que no tienen el dato van abajo, y las cerradas al final siempre. */
export function ordenar(o: Pick<Org, "embudo" | "etapas" | "actividad">, por: Orden, alReves = false): Cliente[] {
  const valor = (a: Cliente): string | number => ({ empresa: a.empresa.toLowerCase(), etapa: -o.etapas.indexOf(a.etapa), fecha: a.fecha_proximo, contacto: ultimoContacto(a, o.actividad), prioridad: PESO[a.prioridad] ?? 1 })[por];
  return [...o.embudo].sort((a, b) => {
    const c = Number(!abierta(a)) - Number(!abierta(b));
    if (c) return c;
    const x = valor(a), y = valor(b);
    if (x === "" || y === "") return Number(x === "") - Number(y === "");
    return (typeof x === "number" ? x - Number(y) : x.localeCompare(String(y))) * (alReves ? -1 : 1) || (PESO[a.prioridad] ?? 1) - (PESO[b.prioridad] ?? 1) || a.empresa.localeCompare(b.empresa);
  });
}
