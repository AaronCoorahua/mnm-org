import "server-only";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DATOS } from "./rutas";

// En global: Next puede cargar este archivo más de una vez y todos tienen que hablar del mismo reloj.
const g = globalThis as unknown as { darOrg?: () => void; prontoOrg?: NodeJS.Timeout };
export const alDespertar = (dar: () => void) => { g.darOrg = dar; };
/** Pasó algo que puede poner a alguien a trabajar: se mira ya, sin esperar al próximo minuto. Varias cosas seguidas son una sola mirada. */
export function despertar(enSegundos = 2) {
  clearTimeout(g.prontoOrg);
  g.prontoOrg = setTimeout(() => g.darOrg?.(), enSegundos * 1000);
}

/** Algo que escribiste y Coordinación todavía no leyó. */
export type Recado = { donde: string; texto: string };
const COLA = path.join(DATOS, "recados.json");
export function recados(): Recado[] { try { return existsSync(COLA) ? JSON.parse(readFileSync(COLA, "utf8")) : []; } catch { return []; } }
export function dejarRecados(rs: Recado[]) { mkdirSync(DATOS, { recursive: true }); writeFileSync(COLA, JSON.stringify(rs, null, 2)); }
/** Lo corregido antes de que lo lea reemplaza a lo anterior. Espera un poco por si sigue escribiendo. */
export function avisar(r: Recado) { dejarRecados([...recados().filter((x) => x.donde !== r.donde), r]); despertar(8); }
