import "server-only";
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import type { Proyectos } from "../tipos";
import { permisosDe, porQueNo } from "./permisos";
import { Aviso, guardarHistorial } from "./py";
import { ORG } from "./rutas";

/** Las carpetas de lo que vende la empresa: rutas desde MNM Org, como ../mi-app. Aparte de empresa.json para que ningún agente pueda sumarse una. */
const RUTA = path.join(ORG, "empresa", "proyectos.json");
function guardados(): string[] { try { const l: unknown = JSON.parse(readFileSync(RUTA, "utf8")); return Array.isArray(l) ? l.filter((x) => typeof x === "string") : []; } catch { return []; } }

/** La carpeta de verdad, o por qué no sirve. */
function mirar(ruta: string): { completa: string; motivo?: string } {
  const completa = path.resolve(ORG, ruta);
  if (!existsSync(completa)) return { completa, motivo: "No encuentro esa carpeta." };
  if (!statSync(completa).isDirectory()) return { completa, motivo: "Eso es un archivo. Pon la carpeta de tu proyecto." };
  const real = realpathSync.native(completa);
  return { completa: real, motivo: porQueNo(real, realpathSync.native(ORG), realpathSync.native(homedir()), existsSync(path.join(real, ".git"))) };
}
const desdeOrg = (completa: string) => path.relative(realpathSync.native(ORG), completa).replace(/\\/g, "/");

/** Los repositorios que están junto a MNM Org, o el que la contiene. */
function cerca(): string[] {
  const arriba = path.dirname(ORG);
  let vecinas: string[] = [];
  try { vecinas = readdirSync(arriba, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(arriba, e.name)); } catch { /* sin permiso para mirar ahí */ }
  return [arriba, ...vecinas].filter((c) => existsSync(path.join(c, ".git"))).map(mirar).filter((m) => !m.motivo).map((m) => desdeOrg(m.completa));
}

export function proyectos(): Proyectos {
  const suyos = guardados().map((ruta) => { const { completa, motivo } = mirar(ruta); return { ruta, nombre: path.basename(completa), motivo }; });
  return { enlazados: suyos, cerca: cerca().filter((r) => !suyos.some((s) => s.ruta === r)).map((ruta) => ({ ruta, nombre: path.basename(path.resolve(ORG, ruta)) })) };
}

export function enlazar(texto: string) {
  const t = texto.trim().replace(/^["']|["']$/g, "").replace(/^~(?=$|[\\/])/, () => homedir()); // Windows copia las rutas entre comillas.
  if (!t) throw new Aviso("Escribe dónde está la carpeta.");
  if (/^(https?:|git@|github\.com)/i.test(t)) throw new Aviso("Eso está en internet. Clónalo al lado de MNM Org y pon aquí su carpeta.");
  const { completa, motivo } = mirar(t);
  if (motivo) throw new Aviso(motivo);
  const ruta = desdeOrg(completa), hay = guardados();
  if (hay.includes(ruta)) throw new Aviso("Esa carpeta ya está enlazada.");
  guardar([...hay, ruta], `Proyecto enlazado: ${ruta}`);
}
export const quitar = (ruta: string) => guardar(guardados().filter((r) => r !== ruta), `Proyecto quitado: ${ruta}`);
function guardar(lista: string[], que: string) { writeFileSync(RUTA, `${JSON.stringify(lista, null, 2)}\n`); guardarHistorial(que); }

/** Lo que se le agrega a un trabajo para que pueda leerlos. Se vuelve a mirar cada vez: una carpeta puede cambiar de lugar. */
export function permisosDeProyectos() {
  const carpetas = guardados().map(mirar).filter((m) => !m.motivo).map((m) => m.completa), ps = carpetas.map((c) => permisosDe(c, realpathSync.native(ORG)));
  return { carpetas: carpetas.map((c) => c.replace(/\\/g, "/")), permitir: ps.flatMap((p) => p.permitir), negar: ps.flatMap((p) => p.negar), ajustes: JSON.stringify({ claudeMdExcludes: ps.flatMap((p) => p.sinCargar) }) };
}
