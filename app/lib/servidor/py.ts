import "server-only";
import { execFile, spawnSync } from "node:child_process";
import { ORG, PYTHON } from "./rutas";

/** Un mensaje para la persona. Cualquier otro error se registra y no se cuenta con detalles. */
export class Aviso extends Error {}

/** Las reglas y los datos viven en scripts/org.py. Aquí solo se le pregunta. */
export function py(...args: string[]): Promise<string> {
  return new Promise((ok, mal) => execFile(PYTHON, ["scripts/org.py", ...args], { cwd: ORG, encoding: "utf8", windowsHide: true, timeout: 60_000, maxBuffer: 20e6, env: { ...process.env, PYTHONIOENCODING: "utf-8" } },
    (e, salida, error) => (e ? mal(new Aviso(error.trim().split("\n").pop() || "No pude leer los archivos de la organización.")) : ok(salida))));
}

/** Lo que cada agente tiene que recordar. Si no se puede leer, trabaja igual sin eso. */
export function aprendido(): Record<string, string[]> {
  try { return JSON.parse(spawnSync(PYTHON, ["scripts/org.py", "aprendido"], { cwd: ORG, encoding: "utf8", windowsHide: true, timeout: 20_000, env: { ...process.env, PYTHONIOENCODING: "utf-8" } }).stdout); } catch (e) { console.error("memoria:", e); return {}; }
}

let espera: NodeJS.Timeout | undefined;
let cola: Promise<unknown> = Promise.resolve();
/** Deja una versión de todo en el historial, de a una. Varios cambios seguidos son una sola versión. */
export function guardarHistorial(que: string, enSegundos = 20) {
  clearTimeout(espera);
  espera = setTimeout(() => { cola = cola.then(() => py("guardar", que)).catch((e) => console.error("historial:", e)); }, enSegundos * 1000);
}
