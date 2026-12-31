import useSWR, { mutate } from "swr";
import type { Automatico } from "./rutinas";
import type { Uso } from "./uso";
import type { Actividad, Cliente, AgenteDetalle, Leccion, MotorVista, Org, Pase, Pieza, Proyectos, Tarea, Trabajo, TrabajoDetalle } from "./tipos";

/** La app no contesta: está cerrada o se está reiniciando. */
export class Apagada extends Error { constructor() { super("La app está apagada. Ábrela otra vez con abrir.cmd o abrir.sh."); } }
const llamar = (url: string, o?: RequestInit) => fetch(url, o).catch(() => { throw new Apagada(); });

/** El contenido de un archivo de la organización. */
export async function leerArchivo(url: string) {
  const r = await llamar(url);
  if (!r.ok) throw new Error("Ese archivo ya no está.");
  return r.text();
}

/** Pide algo a la app y devuelve los datos; si falla, lanza el mensaje que puede leer la persona. */
export async function pedir<T>(url: string, metodo = "GET", cuerpo?: unknown): Promise<T> {
  const r = await llamar(url, { method: metodo, headers: cuerpo ? { "Content-Type": "application/json" } : undefined, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "Algo falló. Inténtalo otra vez.");
  return d;
}

/** Pasa una grabación a texto, ya ordenado. */
export async function transcribir(audio: Blob): Promise<string> {
  const r = await llamar("/api/voz", { method: "POST", headers: { "Content-Type": audio.type }, body: audio });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "Algo falló. Inténtalo otra vez.");
  return d.texto;
}

const leer = <T,>(url: string) => pedir<T>(url);
const ritmo = (vivo?: boolean) => (vivo ? 1500 : 6000);

export const useTrabajos = () => useSWR<Trabajo[]>("/api/trabajos", leer, { refreshInterval: (d) => ritmo(d?.some((t) => t.estado === "marcha")) });
export const useTrabajo = (id: string) => useSWR<TrabajoDetalle>(`/api/trabajos/${id}`, leer, { refreshInterval: (d) => ritmo(d?.estado === "marcha") });
export const useOrg = () => useSWR<Org>("/api/org", leer, { refreshInterval: 20_000 });
export const useAgente = (id: string) => useSWR<AgenteDetalle>(`/api/agentes/${id}`, leer);

export async function cambiarModelo(id: string, modelo: string) {
  await pedir(`/api/agentes/${id}`, "PUT", { modelo });
  await refrescar("/api/org", "/api/motores");
}

/** Los programas que pueden mover al equipo. Comprobarlos toma un momento: se piden solo donde se ven. */
export const useMotores = (si = true) => useSWR<MotorVista[]>(si ? "/api/motores" : null, leer);
export async function cambiarMotor(p: { motor: string; modelo?: string }) {
  await pedir("/api/motores", "POST", p);
  await refrescar("/api/motores", "/api/org");
}

/** Quita algo que un agente aprendió, o lo devuelve. */
export async function cambiarLeccion(agente: string, leccion: string, estado: Leccion["estado"]) {
  await pedir(`/api/agentes/${agente}`, "PUT", { leccion, estado });
  await refrescar("/api/org");
}

export const usePases = () => useSWR<Pase[]>("/api/equipo", leer, { refreshInterval: 10_000 });

/** Cuánto del plan de Claude gastaron los agentes. Cambia solo cuando uno termina. */
export const useUso = () => useSWR<{ uso: Uso | null }>("/api/uso", leer);

export const useAutomatico = () => useSWR<Automatico>("/api/rutinas", leer, { refreshInterval: 15_000 });

export const useProyectos = () => useSWR<Proyectos>("/api/proyectos", leer);
export async function cambiarProyectos(accion: "enlazar" | "quitar", ruta: string) {
  await pedir("/api/proyectos", "POST", { accion, ruta });
  await refrescar("/api/proyectos");
}

/** Pone o quita la empresa inventada. */
export async function cambiarEjemplo(poner: boolean) {
  await pedir("/api/org", "POST", { ejemplo: poner });
  await refrescar("/api/org");
}

/** La versión de la app que está encendida. Cambia cuando se vuelve a preparar. */
export const useVersion = () => useSWR<{ version: string }>("/api/version", leer, { refreshInterval: 20_000 }).data?.version;

export const refrescar = (...claves: string[]) => Promise.all(claves.map((c) => mutate((k) => typeof k === "string" && k.startsWith(c))));

export async function lanzar(p: { texto: string; agente?: string; seguir?: string }) {
  const { id } = await pedir<{ id: string }>("/api/trabajos", "POST", p);
  await refrescar("/api/trabajos", ...(p.seguir ? ["/api/org"] : []));
  return id;
}
export async function cambiarTrabajo(id: string, accion: "detener" | "ocultar" | "mostrar" | "visto") {
  await pedir(`/api/trabajos/${id}`, "PATCH", { accion });
  await refrescar("/api/trabajos");
}
export async function escribirTarea(p: { accion: "nueva" | "cambia" | "quita"; id?: string; datos?: Partial<Tarea> }) {
  // El plan se ve cambiado al instante; si el servidor lo rechaza, vuelve a como estaba.
  const antes = (o?: Org) => (o && p.id ? { ...o, tareas: p.accion === "quita" ? o.tareas.filter((t) => t.id !== p.id) : o.tareas.map((t) => (t.id === p.id ? { ...t, ...p.datos } : t)) } : o);
  void mutate<Org>("/api/org", antes, { revalidate: false });
  try { return await pedir<{ id?: string; sigue?: Tarea[]; leera?: boolean }>("/api/tareas", "POST", p); } finally { await refrescar("/api/org", ...(p.datos?.estado === "hecho" ? ["/api/trabajos"] : [])); }
}
export async function empezarTareas(ids: string[]) {
  const r = await pedir<{ empezaron: string[]; aviso?: string }>("/api/tareas", "POST", { accion: "empezar", ids });
  await refrescar("/api/org", "/api/trabajos", "/api/equipo");
  return r;
}
export async function cambiarBorrador(p: { accion: "enviado" | "descartar" | "restaurar" | "guardar" | "firmar"; archivo: string; cuerpo?: string; asunto?: string; firma?: Record<"nombre" | "telefono" | "linkedin", string> }) {
  await pedir("/api/bandeja", "POST", p);
  await refrescar("/api/org");
}
export async function cambiarAutomatico(p: object) {
  const r = await pedir<{ id?: string }>("/api/rutinas", "POST", p);
  await refrescar("/api/rutinas", "/api/trabajos");
  return r;
}
export async function escribirPieza(p: { accion: "nueva" | "cambia"; id?: string; datos: Partial<Pieza> }) {
  await pedir("/api/contenido", "POST", p);
  await refrescar("/api/org");
}
export async function escribirCliente(p: { accion: "nueva" | "cambia" | "anota" | "borra"; id?: string; datos?: Partial<Cliente> | Partial<Actividad> }) {
  const antes = (o?: Org) => (o && p.accion === "cambia" ? { ...o, embudo: o.embudo.map((a) => (a.id === p.id ? { ...a, ...(p.datos as Partial<Cliente>) } : a)) } : o);
  void mutate<Org>("/api/org", antes, { revalidate: false });
  try { return await pedir<{ id?: string; leera?: boolean }>("/api/clientes", "POST", p); } finally { await refrescar("/api/org"); }
}
