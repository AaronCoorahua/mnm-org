import { existsSync, readdirSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

/** El comando de Python: en Windows es python y en los demás, python3. */
export const PYTHON = process.env.ORG_PYTHON ?? (process.platform === "win32" ? "python" : "python3");
export const ORG = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "..");
export const DATOS = path.join(ORG, "app", ".datos");
/** Donde Claude guarda el registro de cada sesión abierta en esta carpeta. */
const registrosDe = (carpeta: string) => path.join(homedir(), ".claude", "projects", carpeta.replace(/[^a-zA-Z0-9]/g, "-"));
export const REGISTROS = registrosDe(ORG);

/** Donde trabaja el Editor: una copia de la app, nunca la que se está usando. */
export const TALLER = path.join(DATOS, "editor");
export const TALLER_COPIA = path.join(TALLER, "copia");
export const REGISTROS_TALLER = registrosDe(TALLER_COPIA);

/** Claude borra sus registros a los 30 días: aquí queda una copia de todos. */
export const COPIA = path.join(DATOS, "registros");

export const CARPETAS = ["empresa", "ventas", "growth", "finanzas", "producto", "operaciones", "bandeja", "semanas", "videos"];
const TIPOS: Record<string, string> = { ".md": "texto", ".csv": "texto", ".txt": "texto", ".json": "texto", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".mp4": "video/mp4" };

/** Ruta completa de un archivo que la app puede mostrar, o null. Nada fuera de las carpetas de trabajo. */
export function archivoVisible(ruta: string): { completa: string; tipo: string } | null {
  const completa = path.resolve(ORG, ruta);
  const dentro = path.relative(ORG, completa).split(path.sep);
  const tipo = TIPOS[path.extname(completa).toLowerCase()];
  if (!tipo || !CARPETAS.includes(dentro[0]) || dentro.length < 2 || !existsSync(completa)) return null;
  const real = realpathSync.native(completa);
  return path.relative(realpathSync.native(ORG), real).split(path.sep)[0] === dentro[0] ? { completa, tipo } : null;
}

/** Con qué se abre Claude: sin lo de esta app ni lo de otra sesión, y sin claves de API, para que siempre use el plan. */
export const entornoClaude = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDECODE|CLAUDE_CODE_|NODE_OPTIONS|NEXT_|__NEXT|PORT$)/i.test(k))) as NodeJS.ProcessEnv;

/** El Claude que trae la extensión de VS Code, en su versión más nueva; si no, el del PATH. */
export function claude(): string {
  if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
  const ext = path.join(homedir(), ".vscode", "extensions");
  const version = (n: string) => (/claude-code-(\d+)\.(\d+)\.(\d+)/.exec(n) ?? []).slice(1).reduce((s, x) => s * 100000 + Number(x), 0);
  const nombre = process.platform === "win32" ? "claude.exe" : "claude";
  const halladas = existsSync(ext) ? readdirSync(ext).filter((n) => n.startsWith("anthropic.claude-code-")).sort((a, b) => version(b) - version(a)) : [];
  return halladas.map((n) => path.join(ext, n, "resources", "native-binary", nombre)).find((p) => existsSync(p)) ?? "claude";
}
