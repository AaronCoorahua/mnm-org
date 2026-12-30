import "server-only";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { porReiniciar, type Cambio } from "../editor";
import { Aviso } from "./py";
import { ORG, TALLER, TALLER_COPIA } from "./rutas";

// El Editor nunca escribe en la app que se está usando. Aquí hay dos copias iguales: “antes”, que no se toca, y “copia”, donde trabaja. La diferencia entre las dos es el cambio.
const ANTES = path.join(TALLER, "antes"), ESTADO = path.join(TALLER, "estado.json");
const LLEVA = ["app", "scripts", "plantillas", ".claude/agents", "CLAUDE.md", "docs/GUIA.md", "abrir.cmd", "abrir.sh"];
/** Lo que se genera o no es del código. */
const FUERA = /(^|[\\/])(node_modules|\.next|\.datos|__pycache__|next-env\.d\.ts|[^\\/]+\.tsbuildinfo|settings[^\\/]*\.json)$/;

export function leerCambio(): Cambio | undefined { try { return JSON.parse(readFileSync(ESTADO, "utf8")); } catch { return undefined; } }
export function guardarCambio(c: Cambio) {
  mkdirSync(TALLER, { recursive: true });
  writeFileSync(`${ESTADO}.tmp`, JSON.stringify({ ...c, t: Date.now() }));
  renameSync(`${ESTADO}.tmp`, ESTADO);
}
export const olvidarCambio = () => rmSync(ESTADO, { force: true });

/** Deja la copia lista para que el Editor trabaje. Si sigue una conversación con un cambio sin poner, continúa sobre ese. */
export function prepararTaller(seguir?: string) {
  const c = leerCambio();
  if (c?.fase === "probando") throw new Aviso("Estoy probando su último cambio. Espera un momento.");
  if (c && c.fase !== "aplicado") {
    if (seguir !== c.trabajo) throw new Aviso(c.fase === "trabajando" ? "El Editor hace un cambio a la vez. Espera a que termine." : "El Editor ya tiene un cambio esperando. Ponlo o descártalo antes de pedirle otro.");
    return;
  }
  for (const d of [ANTES, TALLER_COPIA]) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  // De a un archivo: Node no copia una carpeta dentro de sí misma, y el taller está dentro de app.
  for (const n of LLEVA.filter((x) => existsSync(path.join(ORG, x)))) for (const r of statSync(path.join(ORG, n)).isDirectory() ? archivosDe(ORG, n) : [n]) cpSync(path.join(ORG, r), path.join(ANTES, r));
  cpSync(ANTES, TALLER_COPIA, { recursive: true });
  // Solo estos permisos: los tuyos y los de los demás agentes no se cargan (--setting-sources project).
  writeFileSync(path.join(TALLER_COPIA, ".claude", "settings.json"), JSON.stringify({ claudeMdExcludes: ["**/CLAUDE.md"], permissions: { deny: ["Edit(/.claude/**)", "Edit(/CLAUDE.md)", "Edit(/app/package.json)", "Edit(/app/package-lock.json)"] }, showThinkingSummaries: true }, null, 2));
}

function archivosDe(raiz: string, dir = ""): string[] {
  return readdirSync(path.join(raiz, dir), { withFileTypes: true }).flatMap((e) => {
    const r = dir ? `${dir}/${e.name}` : e.name;
    return FUERA.test(r) ? [] : e.isDirectory() ? archivosDe(raiz, r) : [r];
  });
}
const contenido = (raiz: string, r: string) => { const p = path.join(raiz, r); return existsSync(p) ? readFileSync(p) : undefined; };
/** Lo que el Editor cambió, agregó o quitó. */
export function cambiados(): string[] {
  if (!existsSync(ANTES) || !existsSync(TALLER_COPIA)) return [];
  return [...new Set([...archivosDe(ANTES), ...archivosDe(TALLER_COPIA)])].sort().filter((r) => { const a = contenido(ANTES, r), b = contenido(TALLER_COPIA, r); return !a || !b || !a.equals(b); });
}

/** Nadie empieza algo que un reinicio vaya a cortar. */
export function siSePuede() {
  if (porReiniciar(leerCambio())) throw new Aviso("La app está por actualizarse. Inténtalo en un minuto.");
}
