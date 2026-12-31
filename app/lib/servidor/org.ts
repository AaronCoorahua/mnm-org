import "server-only";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { agente } from "../agentes";
import { loQueCambio } from "../cambios";
import { LISTAS } from "../listas";
import type { Actividad, Leccion, Cliente, AgenteDetalle, ArchivoInfo, Org, Pieza, Tarea } from "../tipos";
import { CARPETAS, ORG, archivoVisible } from "./rutas";
import { Aviso, guardarHistorial, py } from "./py";
import { guardarModelo as ponerModelo, guardarModeloDelMotor, guardarMotor, guardarPropias, instrucciones, modelos } from "./ajustes";
import type { MotorId } from "../motores";

export { motores } from "./ajustes";

const enlaceFicha = (empresa: string) => {
  const limpio = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const dir = path.join(ORG, "ventas", "fichas");
  const buscada = limpio(empresa);
  const n = existsSync(dir) ? readdirSync(dir).find((f) => f.endsWith(".md") && (buscada === f.slice(0, -3) || buscada.startsWith(`${f.slice(0, -3)}-`) || f.startsWith(`${buscada}-`))) : undefined;
  return n && `ventas/fichas/${n}`;
};

export async function org(): Promise<Org> {
  const d: Org = JSON.parse(await py("todo"));
  return { ...d, modelos: modelos(), archivos: [...Object.keys(LISTAS), ...CARPETAS.flatMap(enCarpeta).map((a) => a.ruta)], embudo: d.embudo.map((x) => ({ ...x, ficha: enlaceFicha(x.empresa) })) };
}

/** Un cambio que hizo la persona: se guarda y queda en el historial. */
async function cambio(que: string, ...args: string[]) { const r = await py(...args); guardarHistorial(que); return r.trim(); }

export const moverBorrador = (accion: "enviado" | "descartar" | "restaurar", archivo: string) => cambio(`${accion} ${archivo}`, accion, archivo);
export const firmar = (archivo: string, f: { nombre: string; telefono: string; linkedin: string }) => cambio("Firma", "firmar", archivo, f.nombre, f.telefono, f.linkedin);
export const ejemplo = (poner: boolean) => cambio(poner ? "Ejemplo" : "Sin ejemplo", "ejemplo", ...(poner ? [] : ["quitar"]));
/** Escribe en el plan. Las reglas (fechas, quién, qué va antes) las comprueba scripts/datos.py. */
export function escribirTarea(orden: "nueva" | "cambia" | "quita", primero: string, datos: Partial<Tarea> = {}) {
  return cambio(`Plan: ${orden} ${primero}`, orden, "tareas", primero, ...opciones(datos));
}
const opciones = (datos: object) => Object.entries(datos).flatMap(([k, v]) => (v === undefined || k === "id" || k === "ficha" ? [] : [`--${k}`, String(v)]));
export const cambiarCliente = (id: string, datos: Partial<Cliente>) => cambio(`Cliente ${id}: ${Object.keys(datos).join(", ")}`, "cambia", "clientes", id, ...opciones(datos));
export const nuevaCliente = (empresa: string) => cambio(`Cliente nuevo: ${empresa}`, "nueva", "clientes", empresa);
export const anotar = (a: Pick<Actividad, "que" | "cliente" | "tipo"> & { fecha?: string }) => cambio(`Nota del cliente ${a.cliente}`, "nueva", "actividad", a.que, "--cliente", a.cliente, "--tipo", a.tipo, ...(a.fecha ? ["--fecha", a.fecha] : []));
export const cambiarPieza = (id: string, datos: Partial<Pieza>) => cambio(`Contenido ${id}: ${Object.keys(datos).join(", ")}`, "cambia", "contenido", id, ...opciones(datos));
export const nuevaPieza = (gancho: string) => cambio(`Idea: ${gancho}`, "nueva", "contenido", gancho, "--estado", "idea");
export const borrarNota = (id: string) => cambio(`Nota ${id} quitada`, "quita", "actividad", id);

/** Cambia el asunto y el texto de un borrador; el resto de la cabecera se queda como estaba. */
export async function guardarBorrador(archivo: string, cuerpo: string, asunto?: string) {
  const v = path.basename(archivo) === archivo && archivo.endsWith(".md") ? archivoVisible(`bandeja/${archivo}`) : null;
  if (!v) throw new Aviso("Ese borrador ya no está en la bandeja.");
  const actual = readFileSync(v.completa, "utf8").replace(/^\uFEFF/, "");
  let cabecera = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(actual)?.[0] ?? "";
  if (asunto !== undefined) cabecera = cabecera.replace(/^asunto:.*$/m, () => `asunto: ${asunto.replace(/\s+/g, " ").trim()}`);
  writeFileSync(v.completa, `${cabecera}\n${cuerpo.trim()}\n`);
  guardarHistorial(`Editaste ${archivo}`);
  const de = (cab: string) => /^asunto:(.*)$/m.exec(cab)?.[1].trim(), antes = /^(---\r?\n[\s\S]*?\r?\n---\r?\n)?([\s\S]*)$/.exec(actual)!;
  const que = loQueCambio([de(antes[1] ?? ""), antes[2]].join("\n"), [de(cabecera), cuerpo].join("\n"));
  if (que) await anotarCorreccion("edito", archivo, que);
}
/** Lo que la persona le cambió a un agente, para que aprenda. Si no se puede anotar, su cambio ya quedó guardado igual. */
export const anotarCorreccion = (tipo: "edito" | "pidio", archivo: string, que: string) => py("nueva", "correcciones", que, "--tipo", tipo, "--archivo", archivo).catch((e) => console.error("corrección:", e));
/** Solo se quita o se devuelve: lo que aprenden lo escriben ellos. */
export const cambiarLeccion = (id: string, estado: Leccion["estado"]) => cambio(`Lección ${id}: ${estado}`, "cambia", "memoria", id, "--estado", estado);

/** Lo que se puede abrir de una carpeta y las de adentro. */
function enCarpeta(dir: string): ArchivoInfo[] {
  if (!existsSync(path.join(ORG, dir))) return [];
  return readdirSync(path.join(ORG, dir), { withFileTypes: true }).flatMap((e) => {
    const ruta = `${dir}/${e.name}`;
    return e.isDirectory() ? enCarpeta(ruta) : archivoVisible(ruta) ? [{ ruta, fecha: statSync(path.join(ORG, ruta)).mtimeMs }] : [];
  });
}

export function detalleAgente(id: string): AgenteDetalle {
  const listas = Object.entries(LISTAS).filter(([, l]) => l.de === id).map(([ruta]) => ({ ruta, fecha: 0 }));
  const archivos = agente(id).carpetas.flatMap(enCarpeta);
  return { ...instrucciones(id), archivos: [...listas, ...archivos.sort((a, b) => b.fecha - a.fecha)] };
}

export async function guardarModelo(id: string, modelo: string) {
  await ponerModelo(id, modelo);
  guardarHistorial(`Modelo de ${id}: ${modelo}`);
}
export async function elegirMotor(m: MotorId) {
  await guardarMotor(m);
  guardarHistorial(`El equipo trabaja con ${m}`);
}
export function elegirModeloDelMotor(m: MotorId, modelo: string) {
  guardarModeloDelMotor(m, modelo);
  guardarHistorial(`Modelo de ${m}: ${modelo || "el que tenga puesto"}`);
}

export function guardarInstrucciones(id: string, texto: string) {
  guardarPropias(id, texto);
  guardarHistorial(`Instrucciones de ${id}`);
}
