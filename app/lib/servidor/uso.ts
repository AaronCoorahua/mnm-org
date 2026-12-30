import "server-only";
import { execFile } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { AGENTES, comando } from "../agentes";
import type { AgenteId } from "../tipos";
import { DURA, alDia, costoDe, usoDe, type Gasto, type Uso } from "../uso";
import { DATOS, REGISTROS, REGISTROS_TALLER, claude, entornoClaude } from "./rutas";

const MEDIDO = path.join(DATOS, "uso.json");
type Dueno = (id: string) => AgenteId | undefined;
const PROYECTOS = path.dirname(REGISTROS);
const igual = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Lo último que Claude guardó en este equipo sobre el plan. */
function guardado() {
  try { return JSON.parse(readFileSync(path.join(homedir(), ".claude.json"), "utf8")).cachedUsageUtilization; } catch { return undefined; }
}

let gasta = false;
/** Le pide a Claude que mire el plan. Es el comando /usage: no conversa ni gasta. Si algún día gastara, no se vuelve a pedir. */
const mirar = () => new Promise<void>((ok) => {
  const h = execFile(claude(), ["-p", "/usage", "--model", "haiku", "--output-format", "json", "--no-session-persistence"], { cwd: DATOS, env: entornoClaude(), encoding: "utf8", windowsHide: true, timeout: 30_000 }, (e, salida) => {
    try { gasta = JSON.parse(salida).total_cost_usd > 0; if (gasta) console.error("uso: /usage ya no es gratis, se deja de pedir"); } catch { if (e) console.error("uso:", e.message); }
    ok();
  });
  h.stdin?.on("error", () => {});
  h.stdin?.end();
});

type Archivo = { leido: number; gastos: Map<string, Gasto> };
const archivos = new Map<string, Archivo>();

/** De quién es una respuesta, según en qué registro está. */
function quienEs(ruta: string, duenoDe: Dueno): (skill?: string) => AgenteId | undefined {
  const [carpeta, sesion, ...sub] = path.relative(PROYECTOS, ruta).split(path.sep);
  if (igual(carpeta, path.basename(REGISTROS_TALLER))) return () => "editor";
  if (!igual(carpeta, path.basename(REGISTROS))) return () => undefined;
  const dueno = duenoDe(sesion.replace(/\.jsonl$/, ""));
  if (!sub.length) return (skill) => dueno ?? comando(skill ?? "")?.agente ?? "manu";
  let tipo: AgenteId | undefined;
  try { const n = JSON.parse(readFileSync(ruta.replace(/\.jsonl$/, ".meta.json"), "utf8")).agentType; tipo = AGENTES.find((a) => a.id === n)?.id; } catch { /* todavía no lo escribió */ }
  return (skill) => tipo ?? comando(skill ?? "")?.agente ?? dueno ?? "manu";
}

/** Lee lo nuevo de un registro. Pesan cientos de megas: se leen por partes y solo desde donde quedó. */
async function leer(ruta: string, pesa: number, duenoDe: Dueno) {
  let a = archivos.get(ruta);
  if (!a || pesa < a.leido) archivos.set(ruta, (a = { leido: 0, gastos: new Map() }));
  if (pesa === a.leido) return;
  const quien = quienEs(ruta, duenoDe);
  let resto: Buffer = Buffer.alloc(0);
  for await (const parte of createReadStream(ruta, { start: a.leido, end: pesa - 1, highWaterMark: 4 << 20 })) {
    const b: Buffer = resto.length ? Buffer.concat([resto, parte]) : parte;
    let i = 0;
    for (let j; (j = b.indexOf(10, i)) >= 0; i = j + 1) {
      const l = b.subarray(i, j);
      if (!l.includes('"usage"')) continue;
      try {
        const d = JSON.parse(l.toString("utf8")), m = d.type === "assistant" && d.message;
        // Una respuesta ocupa varias líneas y todas repiten el mismo gasto.
        if (m?.usage && m.id && !a.gastos.has(m.id)) a.gastos.set(m.id, { t: Date.parse(d.timestamp), costo: costoDe(m.model ?? "", m.usage), quien: quien(d.attributionSkill) });
      } catch { /* una línea dañada no detiene la cuenta */ }
    }
    a.leido += i;
    resto = b.subarray(i);
  }
}

/** Lo que costó cada respuesta de Claude en este equipo desde `desde`: la de los agentes y las tuyas en VS Code. */
async function gastos(desde: number, duenoDe: Dueno): Promise<Gasto[]> {
  const vistos = new Set<string>();
  for (const r of existsSync(PROYECTOS) ? readdirSync(PROYECTOS, { recursive: true, encoding: "utf8" }) : []) {
    if (!r.endsWith(".jsonl")) continue;
    const ruta = path.join(PROYECTOS, r);
    try { const s = statSync(ruta); if (s.mtimeMs < desde) continue; vistos.add(ruta); await leer(ruta, s.size, duenoDe); } catch { /* lo borró mientras se leía */ }
  }
  for (const [ruta, a] of archivos) {
    if (!vistos.has(ruta)) { archivos.delete(ruta); continue; }
    for (const [id, g] of a.gastos) if (g.t < desde) a.gastos.delete(id);
  }
  return [...archivos.values()].flatMap((a) => [...a.gastos.values()]);
}

let midiendo: Promise<void> = Promise.resolve();
/** Mide lo que llevan gastado los agentes y lo guarda. Se llama cuando uno termina; nadie más pregunta por el plan. */
export function medir(duenoDe: Dueno): Promise<void> {
  midiendo = midiendo.then(async () => {
    mkdirSync(DATOS, { recursive: true });
    if (!gasta) await mirar();
    const plan = guardado();
    if (Date.now() - (plan?.fetchedAtMs ?? 0) > 5 * 60_000) return; // Claude no contestó: con un total viejo la cuenta saldría mal.
    const u = usoDe(plan, await gastos(Date.now() - DURA.semana, duenoDe));
    if (u) writeFileSync(MEDIDO, JSON.stringify(u));
  }).catch((e) => console.error("uso:", e));
  return midiendo;
}

/** Lo último que se midió. Si un agente acaba de terminar, espera a que salga su cuenta. */
export async function uso(): Promise<Uso | null> {
  await midiendo;
  try { return alDia(JSON.parse(readFileSync(MEDIDO, "utf8"))); } catch { return null; }
}
