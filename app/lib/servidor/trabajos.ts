import "server-only";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { AGENTES, separar } from "../agentes";
import { motor as datosDe, type MotorId } from "../motores";
import type { AgenteId, Estado, Paso, Trabajo, TrabajoDetalle, Turno } from "../tipos";
import { acortar, comillas, enCurso, lineas, pasosDe, turnosDe } from "./registro";
import { cambiados, extraDeManu, modeloDe, modeloDelMotor, motorDe, reglasPara } from "./ajustes";
import { ordenDe } from "./aislar";
import { expandir } from "./encargo";
import { errorDe, esNuestro, sesionDe, traducir, type Pedido } from "./eventos";
import { carpetasDeProgramas, entornoDe, noSirve, programa } from "./motores";
import { AL_EMPEZAR, CORRE, ESCRIBE, ESCRIBE_SUELTOS, comoRegla } from "./permisos";
import { permisosDeProyectos } from "./proyectos";
import { Aviso, guardarHistorial } from "./py";
import { despertar } from "./reloj";
import { COPIA, DATOS, ORG, PYTHON, REGISTROS, claude, entornoClaude } from "./rutas";
import { medir } from "./uso";

const MAXIMO = 4;
/** Lo que un agente puede hacer sin preguntar. Todo lo demás se le niega: aquí no hay nadie mirando para aprobar.
 * De tu equipo lee solo esta carpeta y los proyectos que enlazaste: navega por internet, y una página podría pedirle que cuente lo que ve. */
const PERMITIDO = [
  "WebSearch", "WebFetch", "Skill", "Agent", `Read(${comoRegla(ORG)}/**)`,
  ...CORRE.map((c) => `Bash(${c})`), ...ESCRIBE.map((c) => `Edit(/${c}/**)`), ...ESCRIBE_SUELTOS.map((c) => `Edit(/${c})`),
];
/** El programa no lo cambia nadie que haya lanzado la app. En el chat de Claude Code sí se puede, con permiso de la persona (.claude/settings.json). */
const NEGADO = ["mcp__*", `Read(${comoRegla(DATOS)}/**)`, ...["app/**", "scripts/**", "plantillas/**", "videos/base/**", ".claude/**", ".githooks/**", "CLAUDE.md"].map((c) => `Edit(/${c})`), ...["Bash", "PowerShell"].flatMap((c) => [`${c}(git push *)`, `${c}(gh *)`])];

type Ficha = { id: string; texto: string; agente?: AgenteId; pid: number; inicio: number; fin?: number; codigo?: number | null; detenido?: boolean; oculto?: boolean; visto?: boolean; solo?: boolean; error?: string; /** Con qué programa va. Sin decirlo, Claude. */ motor?: MotorId; intento?: number; corregido?: boolean;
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
/** Los que lanzó esta misma app encendida. De los demás solo queda el número de proceso, y Windows lo reutiliza: hay que ver si sigue siendo el mismo programa. */
const nuestros = new Set<string>();
const ajenos = new Map<string, { suyo: boolean; t: number }>();
const PROCESO: Record<MotorId, RegExp> = { claude: /claude/i, codex: /codex|node/i, opencode: /opencode/i, grok: /grok/i };
function sigue(f: Ficha): boolean {
  if (!vivo(f.pid)) return false;
  if (nuestros.has(f.id) || process.platform !== "win32") return true;
  const visto = ajenos.get(f.id);
  if (visto && (!visto.suyo || Date.now() - visto.t < 30_000)) return visto.suyo;
  const quien = spawnSync("tasklist", ["/FI", `PID eq ${f.pid}`, "/FO", "CSV", "/NH"], { encoding: "utf8", windowsHide: true }).stdout;
  const suyo = PROCESO[f.motor ?? "claude"].test(quien);
  ajenos.set(f.id, { suyo, t: Date.now() });
  return suyo;
}

/** Copia los registros que cambiaron. */
function copiarRegistros() {
  try {
    if (existsSync(REGISTROS)) cpSync(REGISTROS, COPIA, { recursive: true, preserveTimestamps: true, filter: (de, a) => {
      const s = statSync(de);
      return s.isDirectory() || (/\.jsonl?$/.test(de) && (!existsSync(a) || statSync(a).size !== s.size));
    } });
  } catch (e) { console.error("copia de registros:", e); }
}
/** Donde está el registro de una conversación: el de Claude o, si ya lo borró, la copia. Lo de los otros programas se escribe directo en la copia. */
const carpetaDe = (id: string) => (existsSync(path.join(REGISTROS, `${id}.jsonl`)) ? REGISTROS : COPIA);

const texto = (ruta: string) => { try { return readFileSync(ruta, "utf8"); } catch { return ""; } };
/** Lo que el programa contestó al cerrar. Sirve para contar por qué falló (sin sesión, sin cupo). */
function cierre(id: string, m: MotorId = "claude"): { error?: string } {
  if (m === "claude") {
    try {
      const d = JSON.parse(comillas(texto(path.join(DATOS, `${id}.salida`))));
      return d.is_error ? { error: String(d.result ?? d.errors?.[0] ?? "").slice(0, 300) } : {};
    } catch { return {}; }
  }
  const dijo = errorDe(texto(path.join(COPIA, `${id}.jsonl`))) ?? texto(path.join(DATOS, `${id}.error`)).split(/\r?\n/).filter((l) => /error|fail|invalid|denied|unauthori|not logged/i.test(l)).at(-1)?.slice(0, 300), { nombre, entrar } = datosDe(m);
  if (dijo && /\b401\b|unauthori[sz]ed|not logged in|log ?in|sign in|api key|credential|authenticat/i.test(dijo)) return { error: `${nombre} no tiene tu cuenta. Abre una terminal, corre ${entrar} e inténtalo otra vez. Dijo: ${dijo}` };
  return dijo ? { error: `${nombre}: ${dijo}` } : {};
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

  const crudo = readFileSync(principal, "utf8"), ls = esNuestro(crudo) ? traducir(crudo) : lineas(crudo);
  // La carpeta de entonces: si después se movió o cambió de nombre, las rutas de esa conversación siguen siendo las viejas.
  const raiz = ls.find((l) => l.cwd)?.cwd ?? ORG;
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

/** El programa de una conversación y, si no es Claude, cómo la llama él. */
function deQuien(id: string): { motor: MotorId; sesion?: string } {
  const p = path.join(carpetaDe(id), `${id}.jsonl`), t = p.startsWith(COPIA) ? texto(p) : "";
  return esNuestro(t) ? { motor: "claude", ...sesionDe(t) } : { motor: "claude" };
}
/** Un comando detenido a medias no deja conversación que se pueda retomar: solo el pedido en la cola. */
function retomable(id: string) {
  const { motor, sesion } = deQuien(id);
  if (motor !== "claude") return Boolean(sesion && programa(motor));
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
  // Recién mandado: el programa tarda un momento en anotar el pedido nuevo de una conversación.
  if (f && turnos.at(-1)!.pedido !== f.texto && f.inicio > turnos.at(-1)!.t && !f.fin) turnos.push({ pedido: f.texto, t: f.inicio, pasos: [] });
  const estado = estadoDe(f, l);
  const ultimo = turnos.at(-1)!;
  const pasos = turnos.flatMap((t) => t.pasos);
  const equipo = l?.equipo ?? [f?.agente ?? separar(turnos[0].pedido).comando?.agente ?? "manu"];
  const vista = ultimo.pasos.filter((p) => p.tipo !== "dijo").at(-1);
  const error = estado === "fallo" ? f?.error || cierre(id, f?.motor).error || "Se interrumpió antes de terminar." : undefined;
  return {
    id, turnos, estado, equipo, agente: equipo[0], pedido: ultimo.pedido, inicio: ultimo.t || turnos[0].t,
    fin: estado === "marcha" ? Date.now() : f?.fin ?? l?.modificado ?? turnos[0].t,
    ahora: estado === "marcha" ? (vista ? (vista.tipo === "penso" ? "Pensando" : enCurso(vista.texto)) : "Empezando") : undefined,
    respuesta: ultimo.respuesta, error,
    archivos: conImagenes([...new Set(pasos.filter((p) => p.tipo === "escribio" && !p.fallo && p.ruta).map((p) => p.ruta!))]),
    pasos: pasos.length, desdeApp: Boolean(f), visto: !f || Boolean(f.visto), solo: Boolean(f?.solo), motor: f?.motor ?? "claude", intento: f?.intento ?? 1, corregido: Boolean(f?.corregido),
  };
}

let copiado = false;
export function listar(limite = 80): Trabajo[] {
  if (!copiado) { copiado = true; copiarRegistros(); }
  const ids = new Set<string>();
  for (const [carpeta, fin] of [[REGISTROS, ".jsonl"], [COPIA, ".jsonl"], [DATOS, ".json"]] as const)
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

/** Lo que hace falta para abrir uno de los programas que no son Claude. Deja el pedido anotado en su registro. */
function preparar(m: Pedido["motor"], id: string, de: AgenteId, entrada: string, pedido: string, seguir: string | undefined, otras: ReturnType<typeof permisosDeProyectos>) {
  const p = programa(m)!, comando = separar(entrada).comando, env = entornoDe(m);
  env.ORG_QUIEN = de;
  const consulta = (args: string[]) => spawnSync(PYTHON, ["scripts/org.py", ...args], { cwd: ORG, env, encoding: "utf8", windowsHide: true, timeout: 30_000 }).stdout ?? "";
  const completo = comando ? expandir(readFileSync(path.join(ORG, ".claude", "skills", comando.id, "SKILL.md"), "utf8"), separar(entrada).resto, consulta) : entrada;
  let arbol: string | undefined = ORG;
  while (arbol && !existsSync(path.join(arbol, ".git"))) arbol = path.dirname(arbol) === arbol ? undefined : path.dirname(arbol);
  const archivo = path.join(DATOS, `${id}.encargo`);
  const o = ordenDe(m, { org: ORG, arbol, proyectos: otras.carpetas, programas: m === "codex" ? carpetasDeProgramas() : [], windows: process.platform === "win32", modelo: modeloDelMotor(m), empezar: comando?.id === "empezar", seguir, id, reglas: reglasPara(de, otras.carpetas), pedido: completo, archivo });
  const args = [...p.antes, ...o.args];
  if (process.platform === "win32" && args.join(" ").length > 31_000) throw new Aviso(`Esta carpeta está muy adentro y ${datosDe(m).nombre} no acepta una ruta tan larga. Muévela más cerca del disco.`);
  mkdirSync(COPIA, { recursive: true });
  if (o.guardar) writeFileSync(archivo, o.guardar);
  closeSync(openSync(path.join(ORG, "datos.db-journal"), "a")); // Encerrado, un agente puede escribir en este archivo de la base, pero no crearlo.
  const linea: Pedido = { type: "pedido", motor: m, content: pedido, prompt: comando ? completo : undefined, cwd: ORG, timestamp: new Date().toISOString() };
  appendFileSync(path.join(COPIA, `${id}.jsonl`), `${JSON.stringify(linea)}\n`);
  return { bin: p.bin, args, env: { ...env, ...o.env }, entrada: o.entrada, salida: path.join(COPIA, `${id}.jsonl`) };
}

export async function lanzar(texto: string, quien?: AgenteId, seguir?: string, solo = false, mas: Pick<Ficha, "intento" | "corregido"> = {}): Promise<string> {
  const pedido = texto.trim();
  if (!pedido) throw new Aviso("Escribe qué necesitas.");
  if (pedido.length > 20_000) throw new Aviso("Es muy largo. Guárdalo en un archivo y dile dónde está.");
  if (seguir && !UUID.test(seguir)) throw new Aviso("Ya no encuentro esa conversación.");
  // Una conversación sigue con el programa con el que empezó, aunque después se elija otro.
  const de = quien ?? (seguir ? detalle(seguir)?.agente : undefined) ?? separar(pedido).comando?.agente ?? "manu", sigueIgual = Boolean(seguir && retomable(seguir));
  const motor = seguir && sigueIgual ? deQuien(seguir).motor : motorDe(de);
  if (motor !== "claude") { const mal = await noSirve(motor); if (mal) throw new Aviso(mal); }

  const activos = listar().filter((t) => t.estado === "marcha");
  if (activos.length >= MAXIMO) throw new Aviso(`Ya hay ${MAXIMO} trabajos en marcha. Espera a que termine uno.`);
  const anterior = seguir ? detalle(seguir) : undefined;
  if (seguir && !anterior) throw new Aviso("Ya no encuentro esa conversación.");
  if (anterior?.estado === "marcha") throw new Aviso("Todavía está trabajando. Espera a que termine o detenlo.");

  const cortada = seguir && !sigueIgual ? anterior : undefined;
  const id = seguir && !cortada ? seguir : randomUUID();
  const entrada = cortada ? `Antes te pidieron esto:\n${cortada.turnos.map((t) => t.pedido).join("\n")}\n\n${cortada.respuesta ? `Contestaste: ${cortada.respuesta.slice(0, 3000)}\n\n` : "Te detuvieron a medias. "}Lo que dejaste escrito: ${cortada.archivos.join(", ") || "nada"}. Míralo y sigue desde ahí.\n\nAhora te dicen:\n${pedido}` : pedido;
  const agente = quien ?? anterior?.agente;
  const otras = permisosDeProyectos();
  mkdirSync(DATOS, { recursive: true });
  const orden = motor === "claude" ? conClaude(id, entrada, pedido, agente, Boolean(seguir && !cortada), otras) : preparar(motor, id, de, entrada, pedido, seguir && !cortada ? deQuien(seguir).sesion : undefined, otras);

  guardarHistorial(`Antes de: ${pedido}`, 0); // Si el agente daña algo, así estaba todo.
  const salida = openSync(orden.salida, motor === "claude" ? "w" : "a"), error = openSync(path.join(DATOS, `${id}.error`), "w");
  const hijo = spawn(orden.bin, orden.args, { cwd: ORG, env: orden.env, detached: true, windowsHide: true, stdio: ["pipe", salida, error] });
  closeSync(salida); closeSync(error);
  const cerrar = (codigo: number | null, aviso?: string) => {
    const f = leerFicha(id), mal = codigo === 0 && motor !== "claude" && errorDe(readFileSync(orden.salida, "utf8")); // Grok cierra bien aunque se haya cortado.
    if (f && f.pid === (hijo.pid ?? -1)) guardarFicha({ ...f, codigo: mal ? 1 : codigo, fin: Date.now(), error: aviso });
    copiarRegistros(); guardarHistorial(`Después de: ${pedido}`, 1); despertar();
    if (motor === "claude") void medir(duenoDe);
  };
  nuestros.add(id);
  const ficha = leerFicha(id);
  guardarFicha({ id, texto: pedido, agente, motor, viene: cortada ? seguir : ficha?.viene, primero: cortada ? pedido : ficha?.primero, pid: hijo.pid ?? -1, inicio: Date.now(), solo, ...mas });
  hijo.on("error", () => cerrar(1, motor === "claude" ? "No encuentro Claude Code en este equipo. Instálalo desde claude.com/claude-code y entra con tu cuenta, o elige otro programa en Equipo, Proveedores." : `No pude abrir ${datosDe(motor).nombre}. Míralo en Equipo, Proveedores.`));
  hijo.on("exit", (c) => cerrar(c));
  hijo.stdin?.on("error", () => {});
  hijo.stdin?.end(orden.entrada);
  if (cortada) ocultar(seguir!, true);
  hijo.unref();
  return id;
}

/** Claude lee solo las reglas, los agentes y los comandos de esta carpeta. */
function conClaude(id: string, entrada: string, pedido: string, agente: AgenteId | undefined, sigue: boolean, otras: ReturnType<typeof permisosDeProyectos>) {
  const equipo = cambiados(otras.carpetas), deManu = extraDeManu(otras.carpetas);
  if (equipo) writeFileSync(path.join(DATOS, `${id}.equipo`), equipo);
  const args = ["-p", ...(sigue ? ["--resume", id] : ["--session-id", id]), "--output-format", "json",
    // --model le ganaría al de la ficha de un agente, así que solo va cuando quien habla es Manu. Lo que la empresa cambió de los demás va en --agents.
    ...(agente && agente !== "manu" && !entrada.startsWith("/") ? ["--agent", agente] : ["--model", modeloDe("manu"), ...(deManu ? ["--append-system-prompt", deManu] : [])]),
    ...(equipo ? ["--agents", path.join(DATOS, `${id}.equipo`)] : []), "--settings", otras.ajustes,
    "--thinking-display", "summarized",
    "--disallowedTools", ...NEGADO, ...otras.negar, "--allowedTools", ...PERMITIDO, ...otras.permitir, ...(separar(entrada).comando?.id === "empezar" ? AL_EMPEZAR.map((r) => `Edit(/${r})`) : [])];
  const env = entornoClaude();
  env.ORG_QUIEN = agente ?? separar(pedido).comando?.agente ?? "manu"; // Con esto la base anota quién escribió cada cosa.
  env.CLAUDE_CODE_DISABLE_AUTO_MEMORY = "1"; // Esa memoria es de quien programa; la de la empresa está en datos.db.
  return { bin: claude(), args, env, entrada, salida: path.join(DATOS, `${id}.salida`) };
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
