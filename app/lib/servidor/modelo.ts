import "server-only";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ORG } from "./rutas";

const RUTA = path.join(ORG, "empresa", "coordinacion.json");
/** Con qué modelo trabaja Coordinación. Los demás lo tienen en su ficha. */
export function modeloManu(): string { try { return JSON.parse(readFileSync(RUTA, "utf8")).modelo || "claude-sonnet-5-6"; } catch { return "claude-sonnet-5-6"; } }
export const guardarModeloManu = (modelo: string) => writeFileSync(RUTA, `${JSON.stringify({ modelo }, null, 2)}\n`);
