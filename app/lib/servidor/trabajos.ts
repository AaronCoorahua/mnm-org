import "server-only";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { AGENTES, separar } from "../agentes";
import type { AgenteId, Estado, Paso, Trabajo, TrabajoDetalle, Turno } from "../tipos";
import { acortar, comillas, enCurso, lineas, pasosDe, turnosDe } from "./registro";
import { modeloManu } from "./modelo";
import { Aviso, guardarHistorial } from "./py";
import { despertar } from "./reloj";
import { COPIA, DATOS, ORG, REGISTROS, REGISTROS_TALLER, TALLER_COPIA, claude, entornoClaude } from "./rutas";
import { guardarCambio, prepararTaller, siSePuede } from "./taller";
import { medir } from "./uso";

const MAXIMO = 4;
/** Los agentes leen esta carpeta y nada más del equipo: navegan por internet, y una página podría pedirles que cuenten lo que ven. */
const COMO_REGLA = "//" + ORG.replace(/\\/g, "/").replace(/^([A-Za-z]):/, (_, d: string) => d.toLowerCase()).replace(/^\//, "");
/** Lo que un agente puede hacer sin preguntar. Todo lo demás se le niega: aquí no hay nadie mirando para aprobar. */
const PERMITIDO = [
  "WebSearch", "WebFetch", "Skill", "Agent", `Read(${COMO_REGLA}/**)`,
  "Bash(python scripts/org.py estado)", "Bash(python scripts/org.py revisar *)", "Bash(python scripts/org.py lectura *)", "Bash(python scripts/org.py cuenta *)", "Bash(python scripts/org.py lista *)", "Bash(python scripts/org.py nueva *)", "Bash(python scripts/org.py cambia *)", "Bash(python scripts/org.py quita tareas *)", "Bash(node scripts/video.mjs *)",
  ...["ventas", "growth", "finanzas", "producto", "operaciones", "bandeja", "semanas", "videos"].map((c) => `Edit(/${c}/**)`),
  "Edit(/empresa/negocio.md)", "Edit(/empresa/decisiones.md)",
];
/** Contar qué hace la empresa es lo único que deja a un agente escribir sus metas y sus precios: lo está dictando la persona. */
const AL_EMPEZAR = ["metas.md", "empresa.json", "voz.md"].map((n) => `Edit(/empresa/${n})`);
/** El Editor trabaja en su copia, sin internet ni datos de la empresa: solo lee código, lo cambia y corre las pruebas. */
const PERMITIDO_EDITOR = ["Edit(/app/**)", "Edit(/scripts/**)", "Edit(/docs/GUIA.md)", "Edit(/abrir.cmd)", "Edit(/abrir.sh)", `Read(${COMO_REGLA}/app/node_modules/next/dist/docs/**)`, "Bash(node app/comprobar.mjs)"];

type Ficha = { id: string; texto: string; agente?: AgenteId; pid: number; inicio: number; fin?: number; codigo?: number | null; detenido?: boolean; oculto?: boolean; visto?: boolean; solo?: boolean; error?: string;
  /** La conversación detenida de la que sigue esta, y lo que se escribió para seguirla. */ viene?: string; primero?: string };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const rutaFicha = (id: string) => path.join(DATOS, `${id}.json`);

function leerFicha(id: string): Ficha | undefined {
  try { return JSON.parse(readFileSync(rutaFicha(id), "utf8")); } catch { return undefined; }
}
function guardarFicha(f: Ficha) {
  mkdirSync(DATOS, { recursive: true });
  writeFileSync(`${rutaFicha(f.id)}.tmp`, JSON.stringify(f));
  renameSync(`${rutaFicha(f.id)}.tmp`, rutaFicha(f.id));
}
const vivo = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
/** Los que lanzó esta misma app encendida. De los demás solo queda el número de proceso, y Windows lo reutiliza: hay que ver si sigue siendo Claude. */
const nuestros = new Set<string>();
const ajenos = new Map<string, { claude: boolean; t: number }>();
function sigue(f: Ficha): boolean {
  if (!vivo(f.pid)) return false;
  if (nuestros.has(f.id) || process.platform !== "win32") return true;
  const visto = ajenos.get(f.id);
  if (visto && (!visto.claude || Date.now() - visto.t < 30_000)) return visto.claude;
  const quien = spawnSync("tasklist", ["/FI", `PID eq ${f.pid}`, "/FO", "CSV", "/NH"], { encoding: "utf8", windowsHide: true }).stdout;
  const claude = /claude/i.test(quien);
  ajenos.set(f.id, { claude, t: Date.now() });
  return claude;
}

/** Copia los registros que cambiaron. */
function copiarRegistros() {
  try {
    for (const r of [REGISTROS, REGISTROS_TALLER]) if (existsSync(r)) cpSync(r, COPIA, { recursive: true, preserveTimestamps: true, filter: (de, a) => {
      const s = statSync(de);
      return s.isDirectory() || (/\.jsonl?$/.test(de) && (!existsSync(a) || statSync(a).size !== s.size));
    } });
  } catch (e) { console.error("copia de registros:", e); }
}
/** Donde está el registro de una conversación: el de Claude o, si ya lo borró, la copia. */
const carpetaDe = (id: string) => [REGISTROS, REGISTROS_TALLER].find((r) => existsSync(path.join(r, `${id}.jsonl`))) ?? COPIA;

/** Lo que Claude contestó al cerrar. Sirve para contar por qué falló (sin sesión, sin cupo). */
function cierre(id: string): { error?: string } {
  try {
    const d = JSON.parse(comillas(readFileSync(path.join(DATOS, `${id}.salida`), "utf8")));
    return d.is_error ? { error: String(d.result ?? d.errors?.[0] ?? "").slice(0, 300) } : {};
  } catch { return {}; }
}

// ── leer ──────────────────────────────────────────────────────────────

type Leido = { turnos: Turno[]; equipo: AgenteId[]; modificado: number; cerrado: boolean };
const memoria = new Map<string, { huella: string; leido: Leido }>();
const esAgente = (n: string): n is AgenteId => AGENTES.some((a) => a.id === n);

function leer(id: string): Leido | undefined {
  const carpeta = carpetaDe(id), principal = path.join(carpeta, `${id}.jsonl`);
  if (!existsSync(principal)) return undefined;
  const sub = path.join(carpeta, id, "subagents");
  const hijos = existsSync(sub) ? readdirSync(sub).filter((n) => n.endsWith(".jsonl")).map((n) => path.join(sub, n)) : [];
  const datos = [principal, ...hijos].map((p) => statSync(p));
  const huella = datos.map((d) => `${d.size}:${d.mtimeMs}`).join("|");
  const previo = memoria.get(id);
  if (previo?.huella === huella) return previo.leido;

  const ls = lineas(readFileSync(principal, "utf8"));
  const raiz = leerFicha(id)?.agente === "editor" ? TALLER_COPIA : ORG;
  const turnos = turnosDe(ls, raiz);
  const directo = separar(turnos[0]?.pedido ?? "").comando?.agente ?? leerFicha(id)?.agente ?? "manu";
  const propio = pasosDe(ls, directo, raiz);
  const pasos: Paso[] = propio.pasos;
  const finales: { t: number; texto: string }[] = propio.final ? [propio.final] : [];
  const equipo = new Set<AgenteId>([directo]);
  for (const h of hijos) {
    let quien: AgenteId = directo;
    try { const n = JSON.parse(readFileSync(h.replace(/\.jsonl$/, ".meta.json"), "utf8")).agentType; if (esAgente(n)) quien = n; } catch { /* todavía no lo escribió */ }
    equipo.add(quien);
    const texto = lineas(readFileSync(h, "utf8"));
    const p = pasosDe(texto, quien, raiz);
    pasos.push(...p.pasos);
    // Un comando que corre entero en un agente deja sus instrucciones y su respuesta solo en el registro de ese agente.
    if (hijos.length === 1 && !propio.final) {
      if (p.final) finales.push(p.final);
      const u = texto.find((l) => l.type === "user" && typeof l.message?.content === "string")?.message?.content;
      if (typeof u === "string" && turnos[0]) turnos[0].prompt ??= acortar(u.replace(/^Base directory for this skill.*\n/, "").trim(), raiz);
    }
  }
  pasos.sort((a, b) => a.t - b.t);
  turnos.forEach((u, i) => {
    const hasta = turnos[i + 1]?.t ?? Infinity;
    const suyo = (t: number) => (i === 0 || t >= u.t) && t < hasta;
    u.pasos = pasos.filter((p) => suyo(p.t));
    u.respuesta ??= finales.filter((f) => suyo(f.t)).at(-1)?.texto;
  });
  // Las respuestas intermedias de una conversación larga: el último texto antes del siguiente pedido.
  const textos = ls.filter((l) => l.type === "assistant" && l.message?.stop_reason === "end_turn" && Array.isArray(l.message.content))
    .flatMap((l) => (l.message!.content as { type: string; text?: string }[]).filter((b) => b.type === "text" && b.text?.trim()).map((b) => ({ t: Date.parse(l.timestamp ?? "") || 0, texto: acortar(b.text!.trim(), raiz) })));
  turnos.forEach((u, i) => { u.respuesta ??= textos.filter((x) => x.t >= u.t && x.t < (turnos[i + 1]?.t ?? Infinity)).at(-1)?.texto; });

  const leido = { turnos, equipo: [...equipo], modificado: Math.max(...datos.map((d) => d.mtimeMs)), cerrado: Boolean(turnos.at(-1)?.respuesta) };
  memoria.set(id, { huella, leido });
  return leido;
}

function estadoDe(f: Ficha | undefined, l: Leido | undefined): Estado {
  if (!f) return !l || l.cerrado || Date.now() - l.modificado > 90_000 ? "listo" : "marcha";
  if (f.detenido) return "detenido";
  if (f.codigo === undefined && sigue(f)) return "marcha";
  return f.codigo === 0 || (f.codigo === undefined && l?.cerrado) ? "listo" : "fallo";
}

/** Las imágenes y el video no los escribe el agente sino un script: se buscan junto a su guion. */
function conImagenes(rutas: string[]) {
  const temas = new Set(rutas.flatMap((r) => /^videos\/[\w-]+(?=\/)/.exec(r)?.[0] ?? []));
  const hallados = [...temas].flatMap((t) => [t, `${t}/imagenes`].flatMap((d) => (existsSync(path.join(ORG, d)) ? readdirSync(path.join(ORG, d)).filter((n) => /\.(png|mp4)$/.test(n)).sort((a, b) => parseFloat(a) - parseFloat(b)).map((n) => `${d}/${n}`) : [])));
  return [...new Set([...rutas, ...hallados])];
}

/** Un comando detenido a medias no deja conversación que Claude pueda retomar: solo el pedido en la cola. */
function retomable(id: string) {
  const p = path.join(carpetaDe(id), `${id}.jsonl`);
  return !p.startsWith(COPIA) && existsSync(p) && lineas(readFileSync(p, "utf8")).some((l) => (l.type === "user" || l.type === "assistant") && l.message);
}

function armar(id: string): TrabajoDetalle | undefined {
  const f = leerFicha(id);
  if (f?.oculto) return undefined;
  const suyo = leer(id);
  const previo = f?.viene ? leer(f.viene) : undefined;
  const l = previo && suyo ? { ...suyo, equipo: [...new Set([...previo.equipo, ...suyo.equipo])], turnos: [...previo.turnos, ...suyo.turnos.map((t, i) => (i ? t : { ...t, pedido: f!.primero! }))] } : previo ? { ...previo, cerrado: false } : suyo;
  const turnos: Turno[] = l?.turnos.length ? l.turnos : f ? [{ pedido: f.texto, t: f.inicio, pasos: [] }] : [];
  if (!turnos.length) return undefined;
  // Recién mandado: Claude tarda un momento en anotar el pedido nuevo de una conversación.
  if (f && turnos.at(-1)!.pedido !== f.texto && f.inicio > turnos.at(-1)!.t && !f.fin) turnos.push({ pedido: f.texto, t: f.inicio, pasos: [] });
  const estado = estadoDe(f, l);
  const ultimo = turnos.at(-1)!;
  const pasos = turnos.flatMap((t) => t.pasos);
  const equipo = l?.equipo ?? [f?.agente ?? separar(turnos[0].pedido).comando?.agente ?? "manu"];
  const vista = ultimo.pasos.filter((p) => p.tipo !== "dijo").at(-1);
  const error = estado === "fallo" ? f?.error || cierre(id).error || "Se interrumpió antes de terminar." : undefined;
  return {
    id, turnos, estado, equipo, agente: equipo[0], pedido: ultimo.pedido, inicio: ultimo.t || turnos[0].t,
    fin: estado === "marcha" ? Date.now() : f?.fin ?? l?.modificado ?? turnos[0].t,
    ahora: estado === "marcha" ? (vista ? (vista.tipo === "penso" ? "Pensando" : enCurso(vista.texto)) : "Empezando") : undefined,
    respuesta: ultimo.respuesta, error,
    archivos: conImagenes([...new Set(pasos.filter((p) => p.tipo === "escribio" && !p.fallo && p.ruta).map((p) => p.ruta!))]),
    pasos: pasos.length, desdeApp: Boolean(f), visto: !f || Boolean(f.visto), solo: Boolean(f?.solo),
  };
}

let copiado = false;
export function listar(limite = 80): Trabajo[] {
  if (!copiado) { copiado = true; copiarRegistros(); }
  const ids = new Set<string>();
  for (const [carpeta, fin] of [[REGISTROS, ".jsonl"], [REGISTROS_TALLER, ".jsonl"], [COPIA, ".jsonl"], [DATOS, ".json"]] as const)
    if (existsSync(carpeta)) for (const n of readdirSync(carpeta)) if (n.endsWith(fin) && UUID.test(n.slice(0, -fin.length))) ids.add(n.slice(0, -fin.length));
  return [...ids].flatMap((id) => {
    const d = armar(id);
    if (!d) return [];
    const t: Trabajo & { turnos?: Turno[] } = { ...d };
    delete t.turnos;
    return [t];
  }).sort((a, b) => b.inicio - a.inicio).slice(0, limite);
}

/** Quién trabajó en una conversación que lanzó esta app. */
export function duenoDe(id: string): AgenteId | undefined { const f = leerFicha(id); return f && (f.agente ?? separar(f.primero ?? f.texto).comando?.agente ?? "manu"); }

export const detalle = (id: string) => (UUID.test(id) ? armar(id) : undefined);

// ── lanzar y detener ──────────────────────────────────────────────────

export function lanzar(texto: string, quien?: AgenteId, seguir?: string, solo = false): string {
  const pedido = texto.trim();
  if (!pedido) throw new Aviso("Escribe qué necesitas.");
  siSePuede();
  if (pedido.length > 20_000) throw new Aviso("Es muy largo. Guárdalo en un archivo y dile dónde está.");
  const activos = listar().filter((t) => t.estado === "marcha");
  if (activos.length >= MAXIMO) throw new Aviso(`Ya hay ${MAXIMO} trabajos en marcha. Espera a que termine uno.`);
  const anterior = seguir ? detalle(seguir) : undefined;
  if (seguir && !anterior) throw new Aviso("Ya no encuentro esa conversación.");
  if (anterior?.estado === "marcha") throw new Aviso("Todavía está trabajando. Espera a que termine o detenlo.");

  const cortada = seguir && !retomable(seguir) ? anterior : undefined;
  const id = seguir && !cortada ? seguir : randomUUID();
  const entrada = cortada ? `Antes te pidieron esto:\n${cortada.turnos.map((t) => t.pedido).join("\n")}\n\nTe detuvieron a medias. Lo que dejaste escrito: ${cortada.archivos.join(", ") || "nada"}. Míralo y sigue desde ahí.\n\nAhora te dicen:\n${pedido}` : pedido;
  const agente = quien ?? anterior?.agente;
  const editor = agente === "editor";
  if (editor) prepararTaller(seguir);
  const args = ["-p", ...(seguir && !cortada ? ["--resume", id] : ["--session-id", id]), "--output-format", "json",
    // El modelo de cada agente está en su ficha (.claude/agents). --model le ganaría, así que solo va cuando quien habla es Manu.
    ...(agente && agente !== "manu" && (editor || !entrada.startsWith("/")) ? ["--agent", agente] : ["--model", modeloManu()]),
    "--thinking-display", "summarized",
    // Nadie llama al Editor por su cuenta: solo tú. Y no usa ni los permisos ni las herramientas de los demás.
    ...(editor ? ["--setting-sources", "project", "--disallowedTools", "mcp__*", "WebSearch", "WebFetch", "Agent", "Skill", "--allowedTools", ...PERMITIDO_EDITOR] : ["--disallowedTools", "mcp__*", "Agent(editor)", "--allowedTools", ...PERMITIDO, ...(separar(entrada).comando?.id === "empezar" ? AL_EMPEZAR : [])])];
  const env = entornoClaude();
  env.ORG_QUIEN = agente ?? separar(pedido).comando?.agente ?? "manu"; // Con esto la base anota quién escribió cada cosa.
  env.CLAUDE_CODE_DISABLE_AUTO_MEMORY = "1"; // Esa memoria es de quien programa; la de la empresa está en empresa/.

  guardarHistorial(`Antes de: ${pedido}`, 0); // Si el agente daña algo, así estaba todo.
  mkdirSync(DATOS, { recursive: true });
  const salida = openSync(path.join(DATOS, `${id}.salida`), "w"), error = openSync(path.join(DATOS, `${id}.error`), "w");
  const hijo = spawn(claude(), args, { cwd: editor ? TALLER_COPIA : ORG, env, detached: true, windowsHide: true, stdio: ["pipe", salida, error] });
  closeSync(salida); closeSync(error);
  const cerrar = (codigo: number | null, aviso?: string) => { const f = leerFicha(id); if (f && f.pid === (hijo.pid ?? -1)) guardarFicha({ ...f, codigo, fin: Date.now(), error: aviso }); copiarRegistros(); guardarHistorial(`Después de: ${pedido}`, 1); despertar(); void medir(duenoDe); };
  nuestros.add(id);
  const ficha = leerFicha(id);
  guardarFicha({ id, texto: pedido, agente, viene: cortada ? seguir : ficha?.viene, primero: cortada ? pedido : ficha?.primero, pid: hijo.pid ?? -1, inicio: Date.now(), solo });
  if (editor) guardarCambio({ trabajo: id, fase: "trabajando", archivos: [], t: Date.now() });
  hijo.on("error", () => cerrar(1, "No encuentro Claude Code en este equipo. Instálalo desde claude.com/claude-code, entra con tu cuenta e inténtalo otra vez."));
  hijo.on("exit", (c) => cerrar(c));
  hijo.stdin?.on("error", () => {});
  hijo.stdin?.end(entrada);
  if (cortada) ocultar(seguir!, true);
  hijo.unref();
  return id;
}

export function detener(id: string) {
  const f = UUID.test(id) ? leerFicha(id) : undefined;
  if (!f || f.codigo !== undefined || !sigue(f)) throw new Aviso("Ese trabajo ya terminó.");
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(f.pid), "/T", "/F"], { windowsHide: true });
  else process.kill(-f.pid, "SIGTERM");
  guardarFicha({ ...f, detenido: true, codigo: null, fin: Date.now() });
}

const marcar = (id: string, marca: Partial<Ficha>) => {
  if (!UUID.test(id)) throw new Aviso("No encuentro ese trabajo.");
  guardarFicha({ ...(leerFicha(id) ?? { id, texto: "", pid: -1, inicio: 0, codigo: 0 }), ...marca });
};
export const ocultar = (id: string, oculto: boolean) => marcar(id, { oculto });
/** La persona ya leyó lo que contestó. */
export const verlo = (id: string) => { if (leerFicha(id)) marcar(id, { visto: true }); };
