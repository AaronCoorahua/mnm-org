/**
 * Lo que cuentan Codex, OpenCode y Grok mientras trabajan, pasado al formato de los registros de Claude: así la app los muestra igual.
 * Puro. En app/.datos/registros/<id>.jsonl hay, por cada pedido, una línea nuestra (`pedido`) y después lo que el programa escribió, tal cual.
 */
import type { MotorId } from "../motores";
import { comillas, type Bloque, type Linea } from "./registro.ts";

export type Pedido = { type: "pedido"; motor: Exclude<MotorId, "claude">; content: string; /** Las instrucciones completas, si vinieron de un comando. */ prompt?: string; cwd: string; timestamp: string };
type Dato = Record<string, unknown>;
const obj = (x: unknown): Dato => (x && typeof x === "object" && !Array.isArray(x) ? (x as Dato) : {});
const txt = (x: unknown) => (typeof x === "string" ? x : "");

/** El comando sin la consola que lo envuelve: `bash -lc 'x'` y `"…pwsh.exe" -Command 'x'` pasan a ser x. */
export function sinConsola(c: string): string {
  const m = /^(?:"[^"]*"|\S+)\s+(?:-lc|-c|-Command|\/c)\s+([\s\S]+)$/i.exec(c);
  if (!m || !/(bash|zsh|sh|pwsh|powershell|cmd)(\.exe)?"?\s/i.test(c.slice(0, c.length - m[1].length))) return c;
  const x = m[1].trim(), q = x[0];
  return (q === "'" || q === '"') && x.endsWith(q) ? x.slice(1, -1).replace(q === "'" ? /''|'\\''/g : /\\"/g, q) : x;
}
/** Leer un archivo desde la consola es leer un archivo. */
function deConsola(comando: string): Bloque {
  const c = sinConsola(comando).trim();
  const lee = /^(?:cat|type|gc|Get-Content(?:\s+-(?:Raw|Encoding\s+\w+))*(?:\s+-(?:Literal)?Path)?|sed\s+-n\s+\S+|head(?:\s+-n?\s*\d+)?|tail(?:\s+-n?\s*\d+)?)\s+(?:"([^"|;&]+)"|'([^'|;&]+)'|([^\s|;&"']+))(?:\s+-(?:Raw|Encoding\s+\w+))*$/i.exec(c);
  if (lee) return { type: "tool_use", name: "Read", input: { file_path: lee[1] ?? lee[2] ?? lee[3] } };
  if (/^(rg|grep|Select-String|Get-ChildItem|gci|ls|dir|find)\b/i.test(c) && !/[|;&]/.test(c)) return { type: "tool_use", name: "Grep", input: { pattern: c } };
  return { type: "tool_use", name: "Bash", input: { command: c } };
}

/** Las herramientas de cada programa, con el nombre que tienen en Claude. */
function herramienta(nombre: string, i: Dato): Bloque {
  const ruta = txt(i.file_path) || txt(i.filePath) || txt(i.target_file) || txt(i.path);
  const de = (name: string, input: Dato): Bloque => ({ type: "tool_use", name, input });
  switch (nombre) {
    case "read": case "read_file": return de("Read", { file_path: ruta });
    case "write": return de("Write", { file_path: ruta });
    case "edit": case "search_replace": case "patch": case "apply_patch": return de("Edit", { file_path: ruta });
    case "bash": case "shell": case "run_terminal_command": case "run_terminal_cmd": return deConsola(txt(i.command));
    case "grep": case "glob": case "list": case "list_dir": return de("Grep", { pattern: txt(i.pattern) || txt(i.target_directory) || ruta });
    case "webfetch": case "web_fetch": return de("WebFetch", { url: txt(i.url) });
    case "websearch": case "web_search": return de("WebSearch", { query: txt(i.query) });
    default: return de(nombre, i);
  }
}
/** Lo que no es trabajo sino apuntes del programa para sí mismo. */
const RUIDO = new Set(["todowrite", "todo_write", "invalid", "todo_list"]);

function partir(texto: string): { pedido: Pedido; eventos: Dato[] }[] {
  const turnos: { pedido: Pedido; eventos: Dato[] }[] = [];
  for (const l of texto.split("\n")) {
    if (!l.trim()) continue;
    let d: Dato;
    try { d = obj(JSON.parse(comillas(l))); } catch { continue; } // la última línea puede estar a medio escribir
    if (d.type === "pedido") turnos.push({ pedido: d as unknown as Pedido, eventos: [] });
    else turnos.at(-1)?.eventos.push(d);
  }
  return turnos;
}

/** Un bloque de lo que hizo, con su hora; y si algo falló o si ya terminó. */
type Hecho = { bloque?: Bloque; t?: number; fallo?: string; fin?: boolean };

function deCodex(e: Dato, vistos: Set<string>): Hecho[] {
  if (e.type === "turn.completed" || e.type === "turn.failed") return [{ fin: true }];
  const i = obj(e.item), id = txt(i.id), nuevo = !vistos.has(id);
  if (e.type !== "item.started" && e.type !== "item.completed") return [];
  const mal = e.type === "item.completed" && (i.status === "failed" || i.status === "declined" || (typeof i.exit_code === "number" && i.exit_code !== 0));
  const con = (bs: Bloque[]): Hecho[] => { vistos.add(id); return [...(nuevo ? bs.map((b, n) => ({ bloque: { ...b, id: `${id}-${n}` } })) : []), ...(mal ? bs.map((_, n) => ({ fallo: `${id}-${n}` })) : [])]; };
  switch (i.type) {
    case "agent_message": return e.type === "item.completed" ? [{ bloque: { type: "text", text: txt(i.text) } }] : [];
    case "reasoning": return e.type === "item.completed" ? [{ bloque: { type: "thinking", thinking: txt(i.text) } }] : [];
    case "command_execution": return con([deConsola(txt(i.command))]);
    case "file_change": return con((Array.isArray(i.changes) ? i.changes : []).map(obj).filter((c) => c.kind !== "delete").map((c) => ({ type: "tool_use", name: c.kind === "add" ? "Write" : "Edit", input: { file_path: txt(c.path) } })));
    // La búsqueda se sabe recién al terminar: al empezar viene vacía.
    case "web_search": { if (e.type !== "item.completed") return []; const a = obj(i.action), url = txt(a.url); return con([url ? herramienta("web_fetch", { url }) : herramienta("web_search", { query: txt(i.query) || txt(a.query) })]); }
    default: return [];
  }
}
function deOpenCode(e: Dato): Hecho[] {
  const p = obj(e.part), t = typeof e.timestamp === "number" ? e.timestamp : undefined;
  if (e.type === "text") return [{ t, bloque: { type: "text", text: txt(p.text) } }];
  if (e.type === "reasoning") return [{ t, bloque: { type: "thinking", thinking: txt(p.text) } }];
  if (e.type === "step_finish") return p.reason === "tool-calls" ? [] : [{ t, fin: true }];
  if (e.type !== "tool_use" || RUIDO.has(txt(p.tool))) return [];
  const s = obj(p.state), id = txt(p.callID);
  return [{ t, bloque: { ...herramienta(txt(p.tool), obj(s.input)), id } }, ...(s.status === "error" ? [{ t, fallo: id }] : [])];
}
function deGrok(e: Dato): Hecho[] {
  if (e.type === "result") return [{ fin: true }];
  const c = obj(e.message).content;
  if (!Array.isArray(c)) return [];
  return c.map(obj).flatMap((b): Hecho[] => {
    if (e.type === "user") return b.type === "tool_result" && b.is_error ? [{ fallo: txt(b.tool_use_id) }] : [];
    if (b.type === "text" || b.type === "thinking") return [{ bloque: b as unknown as Bloque }];
    return (b.type === "tool_use" || b.type === "server_tool_use") && !RUIDO.has(txt(b.name)) ? [{ bloque: { ...herramienta(txt(b.name), obj(b.input)), id: txt(b.id) } }] : [];
  });
}

export const esNuestro = (texto: string) => texto.startsWith('{"type":"pedido"');

/** El registro completo como lo escribiría Claude. */
export function traducir(texto: string): Linea[] {
  const salida: Linea[] = [];
  partir(texto).forEach(({ pedido: p, eventos }, turno) => {
    const inicio = Date.parse(p.timestamp) || 0, vistos = new Set<string>();
    let t = inicio;
    const linea = (type: "user" | "assistant", content: Linea["message"] extends infer M ? (M extends { content: infer C } ? C : never) : never, extra: Partial<Linea> = {}, parada: string | null = null) =>
      salida.push({ type, timestamp: new Date(t).toISOString(), cwd: p.cwd, uuid: `${turno}-${salida.length}`, message: { role: type, stop_reason: parada, content }, ...extra });
    linea("user", p.content);
    if (p.prompt) linea("user", `Base directory for this skill\n${p.prompt}`, { isMeta: true });
    const hechos = eventos.flatMap((e) => (p.motor === "codex" ? deCodex(e, vistos) : p.motor === "opencode" ? deOpenCode(e) : deGrok(e)));
    const fin = hechos.some((h) => h.fin), ultimo = hechos.findLastIndex((h) => h.bloque && h.bloque.type !== "thinking");
    hechos.forEach((h, n) => {
      t = Math.max(t + 1, h.t ?? 0); // Los que no dicen la hora quedan en orden, desde que se les pidió.
      if (h.fallo) linea("user", [{ type: "tool_result", tool_use_id: `${turno}-${h.fallo}`, is_error: true }]);
      if (h.bloque) linea("assistant", [{ ...h.bloque, id: h.bloque.id ? `${turno}-${h.bloque.id}` : undefined }], {}, h.bloque.type === "text" && fin && n === ultimo ? "end_turn" : "tool_use");
    });
  });
  return salida;
}

/** Con qué programa va esa conversación, y cómo la llama él para seguirla. */
export function sesionDe(texto: string): { motor?: Pedido["motor"]; sesion?: string } {
  const ts = partir(texto), motor = ts.at(-1)?.pedido.motor;
  for (const e of ts.flatMap((x) => x.eventos)) { const s = txt(e.thread_id) || txt(e.sessionID) || txt(e.session_id); if (s) return { motor, sesion: s }; }
  return { motor };
}

/** Por qué falló el último pedido, con las palabras del programa. */
export function errorDe(texto: string): string | undefined {
  const u = partir(texto).at(-1);
  for (const e of [...(u?.eventos ?? [])].reverse()) {
    if (e.type === "turn.failed" || e.type === "error") { const x = obj(e.error); return (txt(e.message) || txt(x.message) || txt(obj(x.data).message) || txt(x.name)).slice(0, 300) || undefined; }
    if (e.type === "result" && e.is_error) { const m = txt(e.result) || txt((e.errors as unknown[] | undefined)?.[0]); return m === "cancelled" ? "Quiso hacer algo que no tiene permitido y se detuvo." : m.slice(0, 300) || undefined; }
  }
}
