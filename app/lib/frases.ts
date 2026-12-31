import { persona, separar } from "./agentes.ts";
import { esMotor, motor } from "./motores.ts";
import type { Paso, Tarea } from "./tipos";

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const plural = (n: number, uno: string, varios: string) => (n === 1 ? uno : `${n} ${varios}`);

/** 165000 → “2 min 45 s”. */
export function duracion(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m} min${s % 60 && m < 10 ? ` ${s % 60} s` : ""}` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function hora(t: number, ahora = Date.now()): string {
  const min = Math.floor((ahora - t) / 60_000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  return new Date(t).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** “Lunes 28 de diciembre”. */
export const fechaLarga = (f: Date | string) => mayuscula((typeof f === "string" ? new Date(`${f}T00:00:00`) : f).toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" }).replace(",", ""));

const medianoche = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
/** Hoy, Ayer, Mañana o “Lunes 21 de diciembre”. Acepta un instante o una fecha “2026-12-28”. */
export function dia(t: number | string, ahora = Date.now()): string {
  const f = typeof t === "string" ? new Date(`${t}T00:00:00`) : new Date(t);
  if (Number.isNaN(f.getTime())) return "";
  const n = Math.round((medianoche(f) - medianoche(new Date(ahora))) / 86_400_000);
  if (n === 0) return "Hoy";
  if (n === -1) return "Ayer";
  if (n === 1) return "Mañana";
  return fechaLarga(f);
}

/** Como `dia`, para un rincón: “Mañana”, “29 dic”. */
export function diaCorto(t: number | string, ahora = Date.now()): string {
  const d = dia(t, ahora);
  if (!d || /^(Hoy|Ayer|Mañana)$/.test(d)) return d;
  return new Date(typeof t === "string" ? `${t}T00:00:00` : t).toLocaleDateString("es-PE", { day: "numeric", month: "short" }).replace(/[.]/g, "").replace("-", " ");
}

/** “claude-sonnet-5-6” → “Claude Sonnet 5.6”. */
export const nombreModelo = (m: string) => esMotor(m) ? motor(m).nombre : m.split("-").map((x) => mayuscula(x)).join(" ").replace(/(\d) (?=\d)/g, "$1.");

/** Donde empieza lo que la app agrega a un encargo del plan: lo que hicieron los anteriores. */
export const DEL_PLAN = "\n\nDel plan:";

/** “/prospectar 3 de Lima” → lo que se pidió, como lo diría una persona. */
export function pedidoHumano(texto: string): string {
  const { comando, resto } = separar(texto.split(DEL_PLAN)[0]);
  if (!comando) return resto;
  return resto && comando.id !== "repartir" ? `${comando.etiqueta}: ${resto}` : comando.etiqueta;
}

const NOMBRES: Record<string, string> = {
  "embudo.csv": "Lista de clientes", "experimentos.csv": "Experimentos", "caja.csv": "Caja", "por_pagar.csv": "Por pagar", "soporte.csv": "Consultas de clientes",
  "pedidos.csv": "Lo que piden los clientes", "negocio.md": "El negocio", "metas.md": "Metas", "voz.md": "Cómo hablamos", "contacto.md": "Reglas para escribirle a alguien",
  "decisiones.md": "Decisiones", "puesta-en-marcha.md": "Puesta en marcha", "remitente.json": "Quién firma los correos", "plan.md": "Plan de la semana", "estrategia.md": "La estrategia", "contenido.csv": "Calendario de contenido", "tareas.csv": "El plan", "competencia.csv": "Empresas parecidas", "guion.csv": "Guion", "LEEME.md": "Cómo se llena esta carpeta", "empresa.json": "Nombre, moneda y precios",
};
export function nombreArchivo(ruta: string): string {
  const base = ruta.split("/").pop() ?? ruta;
  const segundo = /\/imagenes\/([\d.]+)\.png$/.exec(ruta)?.[1];
  if (segundo) return `Segundo ${segundo.replace(/\.0$/, "").replace(".", ",")}`;
  const fecha = /^(\d{4}-\d{2}-\d{2})\.\w+$/.exec(base)?.[1];
  if (fecha) return fechaLarga(fecha);
  return NOMBRES[base] ?? mayuscula(base.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/\.\w+$/, "").replace(/[-_]+/g, " "));
}

const TILDES: Record<string, string> = { proximo: "próximo", ultimo: "último", ultima: "última", hipotesis: "hipótesis", numero: "número", que: "qué", despues: "después", quien: "quién", donde: "dónde", pais: "país", revision: "revisión", fiscal: "fiscal", id: "Identificación", web: "página" };
/** “proximo_paso” → “Próximo paso”. */
export const campo = (c: string) => mayuscula(c.split("_").map((x) => TILDES[x] ?? x).join(" "));

const ETAPAS: Record<string, string> = {
  por_investigar: "Por conocer", por_escribir: "Por escribirles", contactado: "Ya les escribiste", conversacion: "Conversando", demo: "Vieron la demo",
  piloto: "Probando", cliente: "Ya compran", perdido: "No se dio", no_contactar: "Pidieron que no les escriban",
};
export const etapa = (e: string) => ETAPAS[e] ?? mayuscula(e.replace(/_/g, " "));

export type Grupo = { id: string; texto: string; pasos: Paso[] };
const JUNTOS: Partial<Record<Paso["tipo"], (n: number) => string>> = {
  leyo: (n) => `Leyó ${plural(n, "un archivo", "archivos")}`,
  busco: (n) => `Buscó en los archivos ${n} veces`,
  internet: (n) => `Hizo ${plural(n, "una búsqueda", "búsquedas")} en internet`,
  abrio: (n) => `Abrió ${plural(n, "una página", "páginas")}`,
};
/** Junta los pasos seguidos del mismo tipo y agente: cinco lecturas son una línea. */
export function agrupar(pasos: Paso[]): Grupo[] {
  const g: Grupo[] = [];
  for (const p of pasos) {
    const u = g.at(-1), previo = u?.pasos[0];
    if (u && previo && JUNTOS[p.tipo] && previo.tipo === p.tipo && previo.agente === p.agente) { u.pasos.push(p); u.texto = JUNTOS[p.tipo]!(u.pasos.length); }
    else g.push({ id: p.id, texto: p.texto, pasos: [p] });
  }
  return g;
}

/** Filas de un CSV sencillo, con comillas. */
export function filasCsv(t: string): string[][] {
  const filas: string[][] = [[]];
  let campo = "", dentro = false;
  const texto = t.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (dentro) { if (c === '"' && texto[i + 1] === '"') { campo += c; i++; } else if (c === '"') dentro = false; else campo += c; }
    else if (c === '"') dentro = true;
    else if (c === ",") { filas.at(-1)!.push(campo); campo = ""; }
    else if (c === "\n") { filas.at(-1)!.push(campo); campo = ""; filas.push([]); }
    else campo += c;
  }
  filas.at(-1)!.push(campo);
  return filas.filter((f) => f.some((x) => x.trim()));
}

/** Quién puede seguir ahora que algo terminó, o nada si nadie lo esperaba. */
export const quienSigue = (ts: Tarea[] = []) => ts.map((t) => (t.para === "direccion" ? `Ahora te toca: ${t.tarea}` : `${persona(t.para).nombre} ya puede seguir: ${t.tarea}`)).join(". ") || undefined;

/** Lo que escribiste no se queda ahí: alguien lo va a leer. */
export const LEERA = "Coordinación lo está leyendo. Si pides algo, se lo da a quien le toca";
