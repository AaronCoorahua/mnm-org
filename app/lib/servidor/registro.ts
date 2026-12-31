/**
 * De los registros de Claude (una línea JSON por evento) a algo que se pueda leer: quién hizo qué, en frases.
 * Puro: recibe texto y devuelve datos. Lo que no se reconoce se ignora; el formato lo decide Claude y puede cambiar.
 */
import { nombreArchivo } from "../frases.ts";
import type { AgenteId, Paso, Turno } from "../tipos";

export type Bloque = { type: string; id?: string; tool_use_id?: string; name?: string; input?: Record<string, unknown>; text?: string; thinking?: string; content?: unknown; is_error?: boolean };
export type Linea = { type: string; subtype?: string; /** La carpeta donde se abrió Claude. */ cwd?: string; operation?: string; content?: string; timestamp?: string; uuid?: string; isMeta?: boolean; isSidechain?: boolean; message?: { role: string; stop_reason?: string | null; content: string | Bloque[] } };

const RUIDO = /<(ide_\w+|system-reminder|local-command-caveat|command-message|task-notification)\b[^>]*>[\s\S]*?<\/\1>/g;

export function lineas(texto: string): Linea[] {
  const salida: Linea[] = [];
  for (const l of texto.split("\n")) {
    // Las copias de cada llamada al modelo pesan mucho y repiten lo mismo.
    if (!l || l.startsWith('{"type":"api-')) continue;
    try { salida.push(JSON.parse(comillas(l))); } catch { /* la última línea puede estar a medio escribir */ }
  }
  return salida;
}

/** Lo que escribió la persona, sin las etiquetas que agrega Claude. Vacío si no lo escribió ella. */
export function limpiarPedido(t: string): string {
  const nombre = /<command-name>(\/?[\w:-]+)<\/command-name>/.exec(t);
  if (nombre) return `${nombre[1].startsWith("/") ? "" : "/"}${nombre[1]} ${/<command-args>([\s\S]*?)<\/command-args>/.exec(t)?.[1] ?? ""}`.trim();
  const limpio = t.replace(RUIDO, "").trim();
  return /^<(local-command|bash-)/.test(limpio) || limpio.startsWith("[Request interrupted") ? "" : limpio;
}

/** Las comillas angulares, que aquí no se usan, pasan a “así”. */
export const comillas = (t: string) => t.replace(/\u00ab/g, "“").replace(/\u00bb/g, "”");

/** Rutas de Windows dentro de un texto → cortas y con “/”. */
export function acortar(t: string, org: string): string {
  const raiz = org.replace(/\\/g, "/");
  const arriba = raiz.slice(0, raiz.lastIndexOf("/"));
  const pat = (r: string) => new RegExp(r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\//g, "[\\\\/]+") + "[\\\\/]+([^`\"'\\n<>|*]*)", "gi");
  return t.replace(pat(raiz), (_, r: string) => r.replace(/\\/g, "/")).replace(pat(arriba), (_, r: string) => r.replace(/\\/g, "/"));
}

const corto = (t: string, n = 90) => { const u = t.replace(/\s+/g, " ").trim(); return u.length > n ? `${u.slice(0, n - 1).trimEnd()}…` : u; };
const sitio = (u: string) => { try { return new URL(u).hostname.replace(/^www\d?\./, ""); } catch { return "una página"; } };
/** Los de la organización se llaman como en la app; los del código, por su nombre. */
const TABLAS: Record<string, string> = { tareas: "el plan", clientes: "los clientes", caja: "la caja", por_pagar: "lo que falta pagar", experimentos: "los experimentos", pedidos: "lo que piden los clientes", soporte: "las consultas de clientes", competencia: "la lista de competidores", contenido: "el calendario de contenido", actividad: "lo que pasó con los clientes", memoria: "lo que aprendió" };
const nombreDe = (r: string) => {
  const tecnica = /skills\/([\w-]+)\//.exec(r)?.[1];
  if (tecnica) return `la técnica ${tecnica}`;
  return /^(empresa|ventas|growth|finanzas|producto|operaciones|bandeja|semanas|videos)\//.test(r) ? `“${nombreArchivo(r)}”` : r.split(/[\\/]/).pop() || r;
};

export function paso(b: Bloque, org: string): Pick<Paso, "tipo" | "texto" | "detalle" | "ruta"> {
  const i = b.input ?? {};
  const s = (k: string) => (typeof i[k] === "string" ? (i[k] as string) : "");
  const completa = acortar(s("file_path"), org).replace(/^\.\//, "");
  // Lo que está fuera de esta carpeta se nombra, pero no se puede abrir desde aquí.
  const ruta = /^[A-Za-z]:|^\/|^~|^\.\./.test(completa) ? undefined : completa;
  const archivo = nombreDe(completa);
  switch (b.name) {
    case "Read": return { tipo: "leyo", texto: `Leyó ${archivo}`, ruta };
    case "Write": return { tipo: "escribio", texto: `Escribió ${archivo}`, ruta };
    case "Edit": return { tipo: "escribio", texto: `Cambió ${archivo}`, ruta };
    case "Glob": case "Grep": return { tipo: "busco", texto: "Buscó en los archivos", detalle: s("pattern") };
    case "WebSearch": return { tipo: "internet", texto: `Buscó “${corto(s("query"), 80)}”` };
    case "WebFetch": return { tipo: "abrio", texto: `Abrió ${sitio(s("url"))}`, detalle: s("url") };
    case "Skill": return { tipo: "leyo", texto: `Repasó la técnica ${s("skill")}` };
    case "Agent": case "Task": return { tipo: "pidio", texto: `Le pidió ayuda a ${s("subagent_type") || "otro agente"}`, detalle: s("prompt") };
    case "Bash": case "PowerShell": {
      const c = s("command");
      if (/org\.py"? revisar/.test(c)) return { tipo: "reviso", texto: "Pasó el borrador por el control", detalle: c };
      if (/org\.py"? lectura/.test(c)) return { tipo: "reviso", texto: "Comprobó que los textos se alcancen a leer", detalle: c };
      if (/org\.py"? cuenta/.test(c)) return { tipo: "reviso", texto: "Hizo una cuenta", detalle: c };
      if (/org\.py"? buscar/.test(c)) return { tipo: "busco", texto: "Buscó en los archivos", detalle: c };
      const dato = /org\.py"? (lista|nueva|cambia|quita) (\w+)/.exec(c);
      if (dato) return { tipo: dato[1] === "lista" ? "reviso" : "anoto", texto: `${{ lista: "Miró", nueva: "Anotó algo en", cambia: "Puso al día", quita: "Quitó algo de" }[dato[1]]} ${TABLAS[dato[2]] ?? "los datos"}`, detalle: c };
      if (/comprobar\.mjs/.test(c)) return { tipo: "reviso", texto: "Corrió las pruebas", detalle: c };
      if (/org\.py"? estado/.test(c)) return { tipo: "reviso", texto: "Miró cómo está la empresa", detalle: c };
      if (/video\.mjs"? final/.test(c)) return { tipo: "reviso", texto: "Generó el video", detalle: c };
      if (/video\.mjs/.test(c)) return { tipo: "reviso", texto: "Sacó imágenes del video", detalle: c };
      return { tipo: "otro", texto: "Usó la consola", detalle: c };
    }
    default: return { tipo: "otro", texto: `Usó ${b.name?.startsWith("mcp__") ? b.name.split("__")[1].replace(/[-_]/g, " ") : b.name ?? "una herramienta"}` };
  }
}

const EN_CURSO: [RegExp, string][] = [[/^Leyó/, "Leyendo"], [/^Escribió/, "Escribiendo"], [/^Cambió/, "Cambiando"], [/^Buscó/, "Buscando"], [/^Abrió/, "Abriendo"], [/^Repasó/, "Repasando"], [/^Le pidió/, "Pidiendo"], [/^Pasó/, "Pasando"], [/^Comprobó/, "Comprobando"], [/^Hizo/, "Haciendo"], [/^Anotó/, "Anotando"], [/^Miró/, "Mirando"], [/^Puso/, "Poniendo"], [/^Quitó/, "Quitando"], [/^Generó/, "Generando"], [/^Sacó/, "Sacando"], [/^Corrió/, "Corriendo"], [/^Usó/, "Usando"]];
/** “Leyó metas.md” → “Leyendo metas.md”. */
export const enCurso = (t: string) => EN_CURSO.reduce((s, [de, a]) => s.replace(de, a), t);

export function pasosDe(ls: Linea[], agente: AgenteId, org: string): { pasos: Paso[]; final?: { t: number; texto: string } } {
  const pasos: Paso[] = [];
  const porId = new Map<string, Paso>();
  let final: { t: number; texto: string } | undefined;
  for (const l of ls) {
    if (l.type !== "assistant" && l.type !== "user") continue;
    const t = Date.parse(l.timestamp ?? "") || 0;
    const c = l.message?.content;
    if (!Array.isArray(c)) continue;
    c.forEach((b, n) => {
      const id = b.id ?? `${l.uuid}-${n}`;
      if (l.type === "user") {
        const p = b.type === "tool_result" && b.is_error && b.tool_use_id && porId.get(b.tool_use_id);
        if (p) p.fallo = true;
      } else if (b.type === "tool_use") {
        const p: Paso = { id, t, agente, ...paso(b, org) };
        pasos.push(p); porId.set(id, p);
      } else if (b.type === "thinking" && b.thinking?.trim()) {
        pasos.push({ id, t, agente, tipo: "penso", texto: "Pensó", detalle: b.thinking.trim() });
      } else if (b.type === "text" && b.text?.trim()) {
        const texto = acortar(b.text.trim(), org);
        if (l.message?.stop_reason === "tool_use") pasos.push({ id, t, agente, tipo: "dijo", texto });
        else final = { t, texto };
      }
    });
  }
  return { pasos, final };
}

/** Los pedidos de la persona en orden, cada uno con su respuesta y las instrucciones completas que recibió el agente. */
export function turnosDe(ls: Linea[], org: string): Turno[] {
  const turnos: Turno[] = [];
  const nuevo = (pedido: string, t: number) => {
    const u = turnos.at(-1);
    // Claude anota el mismo pedido dos veces: al ponerlo en la cola y al atenderlo.
    if (u && !u.respuesta && u.pedido === pedido) return;
    turnos.push({ pedido, t, pasos: [] });
  };
  for (const l of ls) {
    const t = Date.parse(l.timestamp ?? "") || 0;
    const u = turnos.at(-1);
    if (l.type === "queue-operation" && l.operation === "enqueue" && l.content) {
      const p = limpiarPedido(l.content);
      if (p) nuevo(p, t);
    } else if (l.type === "user" && l.message) {
      const c = l.message.content;
      const texto = typeof c === "string" ? c : c.filter((b) => b.type === "text").map((b) => b.text).join("\n");
      if (!texto) continue;
      if (l.isMeta) { if (u && texto.startsWith("Base directory for this skill")) u.prompt = acortar(texto.split("\n").slice(1).join("\n").trim(), org); continue; }
      const p = limpiarPedido(texto);
      if (p) nuevo(p, t);
    } else if (l.type === "system" && l.subtype === "local_command" && u) {
      const r = /<local-command-stdout>([\s\S]*?)<\/local-command-stdout>/.exec(l.content ?? "");
      if (r?.[1].trim()) u.respuesta = acortar(r[1].trim(), org);
    }
  }
  return turnos;
}
