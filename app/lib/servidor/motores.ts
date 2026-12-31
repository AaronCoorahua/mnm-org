import "server-only";
import { execFile, spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { MOTORES, motor, type MotorId } from "../motores";
import { carpetaDelPrograma, perfilCodex } from "./aislar";
import { Aviso } from "./py";
import { ORG, PYTHON, claude, entornoClaude } from "./rutas";

const WIN = process.platform === "win32";
/** Un programa y lo que va antes de sus argumentos: npm deja en Windows un .cmd, que no se puede abrir sin consola, así que se busca lo que hay detrás. */
export type Programa = { bin: string; antes: string[] };

/** Donde npm deja cada uno por dentro. */
const PAQUETES: Record<Exclude<MotorId, "claude">, string[]> = {
  codex: ["@openai/codex/bin/codex.js"], opencode: ["opencode-ai/bin/opencode.exe", "opencode-ai/bin/opencode"], grok: ["@xai-official/grok/bin/grok-native.exe", "@xai-official/grok/bin/grok"],
};
const abrirlo = (p: string): Programa => (/\.[cm]?js$/.test(p) ? { bin: process.execPath, antes: [p] } : { bin: p, antes: [] });
const esArchivo = (p: string) => { try { return statSync(p).isFile(); } catch { return false; } };

function buscar(id: Exclude<MotorId, "claude">): Programa | undefined {
  // Quien apaga a Claude para probar la app apaga a todos: ninguna prueba gasta de una cuenta de verdad.
  if (process.env.CLAUDE_BIN === "nadie" && !process.env[`${id.toUpperCase()}_BIN`]) return undefined;
  const dicho = process.env[`${id.toUpperCase()}_BIN`];
  if (dicho) return esArchivo(dicho) ? abrirlo(dicho) : undefined;
  const casa = homedir();
  const carpetas = [...(process.env.PATH ?? "").split(path.delimiter).filter((c) => path.isAbsolute(c)), path.join(casa, `.${id}`, "bin"), path.join(casa, ".local", "bin"), path.join(casa, ".bun", "bin"),
    ...(WIN ? [path.join(process.env.APPDATA ?? casa, "npm")] : ["/opt/homebrew/bin", "/usr/local/bin", path.join(casa, ".npm-global", "bin")])];
  for (const c of carpetas) {
    if (!WIN) { const p = path.join(c, id); if (esArchivo(p)) return { bin: p, antes: [] }; continue; }
    if (esArchivo(path.join(c, `${id}.exe`))) return abrirlo(path.join(c, `${id}.exe`));
    const dentro = existsSync(path.join(c, `${id}.cmd`)) && PAQUETES[id].map((p) => path.join(c, "node_modules", p)).find(esArchivo);
    if (dentro) return abrirlo(dentro);
  }
}
const hallados = new Map<MotorId, { programa?: Programa; t: number }>();
/** Con qué se abre un motor, si está en este equipo. */
export function programa(id: MotorId): Programa | undefined {
  const previo = hallados.get(id);
  if (previo && Date.now() - previo.t < 30_000) return previo.programa;
  let p: Programa | undefined;
  if (id === "claude") { const c = claude(); p = path.isAbsolute(c) ? { bin: c, antes: [] } : c === "nadie" || spawnSync(c, ["--version"], { windowsHide: true, timeout: 15_000 }).error ? undefined : { bin: c, antes: [] }; }
  else p = buscar(id);
  hallados.set(id, { programa: p, t: Date.now() });
  return p;
}

/** Con qué se abre cualquiera de los otros: sin lo de esta app ni lo de otra sesión, y sin claves de API, para que use la cuenta con la que entraste. En OpenCode sí se dejan: muchas personas conectan ahí su proveedor con una clave. */
export function entornoDe(id: MotorId): NodeJS.ProcessEnv {
  const quita = id === "opencode" ? /^OPENCODE_/i : /^(OPENAI_|CODEX_|XAI_|GROK_)/i;
  const queda = Object.fromEntries(Object.entries(entornoClaude()).filter(([k]) => !quita.test(k) || k === "CODEX_HOME" || k === "GROK_HOME"));
  // OpenCode cree estar donde diga PWD y no donde se le abre.
  return { ...queda, PWD: ORG, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" } as unknown as NodeJS.ProcessEnv;
}

let deProgramas: string[] | undefined;
/** Las carpetas de Python y de Node, para que Codex deje correr los comandos de la empresa. */
export function carpetasDeProgramas(): string[] {
  const r = deProgramas ? undefined : spawnSync(PYTHON, ["-c", "import sys; print(sys.base_prefix); print(sys.prefix)"], { encoding: "utf8", windowsHide: true, timeout: 15_000 }).stdout;
  return (deProgramas ??= [...new Set([...(r ?? "").split(/\r?\n/).filter(Boolean), carpetaDelPrograma(process.execPath)])]);
}

const correr = (p: Programa, args: string[], segundos: number, entorno: NodeJS.ProcessEnv, cwd = ORG) =>
  new Promise<{ mal: boolean; salida: string }>((ok) => { const h = execFile(p.bin, [...p.antes, ...args], { cwd, env: entorno, encoding: "utf8", windowsHide: true, timeout: segundos * 1000 }, (e, s, err) => ok({ mal: Boolean(e), salida: `${s}\n${err}`.trim() })); h.stdin?.end(); });

const revisados = new Map<string, Promise<string | undefined>>();
/** Por qué un motor que está instalado no se puede usar aquí, o nada si sirve. Se prueba de verdad, sin gastar: a Codex se le pide encerrarse, y OpenCode tiene que ser de los que entienden nuestras reglas. */
export function noSirve(id: MotorId): Promise<string | undefined> {
  const p = programa(id);
  if (!p) return Promise.resolve(`No encuentro ${motor(id).nombre} en este equipo.`);
  const clave = `${id}:${p.bin}:${p.antes}`;
  if (!revisados.has(clave)) revisados.set(clave, (async () => {
    if (id === "opencode") {
      const v = /(\d+)\.\d+\.\d+/.exec((await correr(p, ["--version"], 20, entornoDe(id), tmpdir())).salida)?.[1];
      return v === "1" ? undefined : `Esta app conoce los permisos de OpenCode 1 y aquí está la ${v ?? "que no dice cuál es"}. Con otra no se puede asegurar qué toca un agente.`;
    }
    if (id === "codex") {
      const r = await correr(p, ["sandbox", ...perfilCodex({ proyectos: [], programas: carpetasDeProgramas(), windows: WIN, empezar: false }), "-P", "org", "-C", ORG, "--", ...(WIN ? ["cmd.exe", "/d", "/c", "echo ENCERRADO"] : ["/bin/sh", "-c", "echo ENCERRADO"])], 45, entornoDe(id));
      return r.salida.includes("ENCERRADO") && !r.mal ? undefined : WIN ? "Tu Windows todavía no trae el encierro que Codex necesita (Windows 11 24H2 o 25H2, al día). Sin él, un agente podría tocar cualquier archivo." : "Codex no pudo encerrarse en este equipo. Sin eso, un agente podría tocar cualquier archivo.";
    }
  })().catch(() => "No pude comprobarlo."));
  return revisados.get(clave)!.then((x) => { if (x) revisados.delete(clave); return x; }); // Lo que falla se vuelve a mirar: quizá ya lo arregló.
}

export const instalados = () => MOTORES.filter((m) => programa(m.id)).map((m) => m.id);
