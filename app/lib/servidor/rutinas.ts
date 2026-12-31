import "server-only";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { miDia, solas } from "../hoy";
import { MAX_MINUTOS, RUTINAS, proxima, toca, type Ajustes, type Automatico, type Horario, type Rutina, type Ultima } from "../rutinas";
import { enPausa, porCorregir, porReintentar } from "../solo";
import { alDia, empezar, retomar } from "./plan";
import { Aviso, guardarHistorial } from "./py";
import { alDespertar, dejarRecados, recados } from "./reloj";
import { DATOS, ORG } from "./rutas";
import { detener, lanzar, listar, verlo } from "./trabajos";

// Los horarios son tuyos y quedan en el historial. Ningún agente puede escribir este archivo: no está entre lo que se les permite.
const AJUSTES = path.join(ORG, "empresa", "rutinas.json");
const ULTIMAS = path.join(DATOS, "rutinas.json");
/** Cuántos pueden trabajar a la vez sin que nadie los haya mandado. Deja lugar para lo que pida la persona. */
const A_LA_VEZ = 2;

const leer = <T,>(ruta: string, si: T): T => { try { return JSON.parse(readFileSync(ruta, "utf8")); } catch { return si; } };
function escribir(ruta: string, dato: unknown) {
  mkdirSync(path.dirname(ruta), { recursive: true });
  writeFileSync(`${ruta}.tmp`, `${JSON.stringify(dato, null, 2)}\n`);
  renameSync(`${ruta}.tmp`, ruta);
}
const ajustes = (): Ajustes => ({ activo: false, desde: 0, tope: 12, rutinas: {}, ...leer<Partial<Ajustes>>(AJUSTES, {}) });
const ultimas = () => leer<Record<string, Ultima>>(ULTIMAS, {});
const anotarUltima = (id: string, u: Omit<Ultima, "cuando">) => escribir(ULTIMAS, { ...ultimas(), [id]: { ...u, cuando: Date.now() } });
const conHorario = (r: Rutina, a: Ajustes): Rutina => ({ ...r, activa: a.rutinas[r.id]?.activa ?? r.activa, dias: a.rutinas[r.id]?.dias ?? r.dias, hora: a.rutinas[r.id]?.hora ?? r.hora });

const deHoy = () => { const hoy = new Date().toDateString(); return listar().filter((t) => t.solo && new Date(t.inicio).toDateString() === hoy); };

/** Coordinación lee lo que escribiste. Va primero y no cuenta para el tope: habla la persona, no un agente. Si no puede empezar, el recado espera. */
async function escuchar() {
  for (const t of listar()) if (t.pedido.startsWith("/repartir") && t.estado === "listo" && !t.visto && /^Nada por repartir/.test(t.respuesta ?? "")) verlo(t.id);
  if (listar().some((t) => t.estado === "marcha" && t.pedido.startsWith("/repartir"))) return true;
  const rs = recados();
  if (!rs.length) return false;
  await lanzar(`/repartir ${rs.map((r) => `${r.donde}:\n${r.texto}`).join("\n\n")}`);
  dejarRecados([]);
  return true;
}

/** Lo que pasa cada minuto con la app abierta, y al momento cuando algo termina o tú escribes: corre lo que ya le toca y pone a trabajar a quien puede seguir. */
export async function latido() {
  const a = ajustes();
  if (!a.activo) return;
  if (await escuchar()) return; // Lo que escribió puede cambiar el plan: nadie empieza hasta que se reparta.
  const solos = listar().filter((t) => t.solo && t.estado === "marcha");
  for (const t of solos) if (Date.now() - t.inicio > MAX_MINUTOS * 60_000) detener(t.id);
  let libres = Math.min(A_LA_VEZ - solos.length, a.tope - deHoy().length);
  if (libres <= 0) return;

  const ahora = new Date();
  if (enPausa(listar(), ahora.getTime())) return;
  const tocan = RUTINAS.map((r) => conHorario(r, a)).filter((r) => toca(r, Math.max(ultimas()[r.id]?.cuando ?? 0, a.desde, a.rutinas[r.id]?.desde ?? 0), ahora)).sort((x, y) => Number(x.alFinal ?? 0) - Number(y.alFinal ?? 0) || x.hora.localeCompare(y.hora));
  const o = await alDia();
  for (const { borrador, trabajo, avisos } of porCorregir(o, listar(), ahora.getTime()).slice(0, libres)) {
    await retomar(trabajo.id, await lanzar(`El control marcó esto en bandeja/${borrador.archivo}:\n${avisos.map((x) => `- ${x}`).join("\n")}\n\nCorrígelo en ese mismo archivo y vuelve a pasarlo por el control. Lo que dependa de un dato que no tienes, déjalo como está y dilo. No cambies nada más.`, trabajo.agente, trabajo.id, true, { corregido: true }));
    libres--;
  }
  for (const { trabajo, tarea } of porReintentar(o, listar(), ahora.getTime()).slice(0, libres)) {
    if (tarea) await empezar([tarea.id], true); else await lanzar(trabajo.pedido, undefined, undefined, true, { intento: trabajo.intento + 1 });
    verlo(trabajo.id); // El que falló ya no hace falta mirarlo.
    libres--;
  }
  for (const r of tocan) {
    if (libres <= 0 || (r.alFinal && listar().some((t) => t.solo && t.estado === "marcha"))) return;
    const salto = r.sobra?.(o, miDia(o, listar()).revisar.length);
    if (salto) { anotarUltima(r.id, { salto }); continue; }
    anotarUltima(r.id, { trabajo: await lanzar(r.pedido, undefined, undefined, true) });
    libres--;
  }
  if (libres > 0) { const ids = solas(o, listar()).slice(0, libres).map((t) => t.id); if (ids.length) await empezar(ids, true); }
}

/** Un solo reloj por servidor, y un latido a la vez. */
export function encender() {
  const g = globalThis as unknown as { relojOrg?: NodeJS.Timeout };
  if (g.relojOrg) return;
  let ocupado = false;
  const dar = async () => { if (ocupado) return; ocupado = true; try { await latido(); } catch (e) { if (!(e instanceof Aviso)) console.error("rutinas:", e); } finally { ocupado = false; } };
  alDespertar(() => void dar());
  g.relojOrg = setInterval(() => void dar(), 60_000);
  setTimeout(() => void dar(), 5_000);
}

// Windows abre al entrar lo que hay en esta carpeta.
const INICIO = path.join(process.env.APPDATA ?? "", "Microsoft", "Windows", "Start Menu", "Programs", "Startup", "MNM Org.cmd");
function conWindows(si: boolean) {
  if (process.platform !== "win32") throw new Aviso("Esto solo funciona en Windows.");
  if (si) writeFileSync(INICIO, `@echo off\r\nchcp 65001 >nul\r\nstart "" /min "${path.join(ORG, "abrir.cmd")}"\r\n`);
  else rmSync(INICIO, { force: true });
}

/** Si lo que escribas lo va a leer Coordinación sin que la llame. */
export const escucha = () => ajustes().activo;

export function automatico(): Automatico {
  const a = ajustes(), u = ultimas(), ahora = new Date();
  return { activo: a.activo, tope: a.tope, usados: deHoy().length, pausa: a.activo ? enPausa(listar(), ahora.getTime()) : undefined, conWindows: process.platform === "win32" ? existsSync(INICIO) : undefined, rutinas: RUTINAS.map((r) => conHorario(r, a)).map((r) => ({ id: r.id, agente: r.agente, nombre: r.nombre, que: r.que, activa: r.activa, dias: r.dias, hora: r.hora, ultima: u[r.id], sigue: a.activo ? proxima(r, ahora) : undefined })) };
}

export function ajustar(p: { activo?: unknown; tope?: unknown; conWindows?: unknown; id?: unknown; horario?: Partial<Horario> }) {
  if (typeof p.conWindows === "boolean") return conWindows(p.conWindows);
  const a = ajustes(), ahora = Date.now();
  if (typeof p.activo === "boolean") { a.activo = p.activo; a.desde = ahora; } // Al encender no corre lo que ya pasó hoy.
  if (Number.isInteger(p.tope) && Number(p.tope) >= 1 && Number(p.tope) <= 40) a.tope = Number(p.tope);
  if (p.id !== undefined) {
    const r = RUTINAS.find((x) => x.id === p.id), h = p.horario ?? {};
    if (!r) throw new Aviso("No encuentro esa rutina.");
    if (h.hora !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(h.hora)) throw new Aviso("La hora va como 07:30.");
    if (h.dias !== undefined && !(Array.isArray(h.dias) && h.dias.length && h.dias.every((d) => Number.isInteger(d) && d >= 1 && d <= 7))) throw new Aviso("Elige al menos un día.");
    a.rutinas[r.id] = { ...a.rutinas[r.id], ...(typeof h.activa === "boolean" && { activa: h.activa }), ...(h.dias && { dias: [...new Set(h.dias)].sort() }), ...(h.hora && { hora: h.hora }), desde: ahora };
  }
  escribir(AJUSTES, a);
  guardarHistorial("Rutinas");
}

export async function correr(id: string) {
  const r = RUTINAS.find((x) => x.id === id);
  if (!r) throw new Aviso("No encuentro esa rutina.");
  const trabajo = await lanzar(r.pedido);
  anotarUltima(id, { trabajo });
  return { id: trabajo };
}
