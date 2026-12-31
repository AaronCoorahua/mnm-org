/**
 * Con qué órdenes se abre cada programa que no es Claude, para que un agente pueda lo mismo con todos: leer esta carpeta y los proyectos
 * enlazados, escribir en las suyas y correr org.py. Puro: recibe rutas y devuelve argumentos. Lo de Claude está en trabajos.ts.
 */
import path from "node:path";
import type { MotorId } from "../motores";
import { AL_EMPEZAR, CLAVES, CORRE, ESCRIBE, ESCRIBE_SUELTOS } from "./permisos.ts";

export type Encierro = {
  org: string; /** Donde está el .git que contiene esta carpeta, si hay: OpenCode cuenta las rutas desde ahí. */ arbol?: string; /** Los proyectos enlazados: solo se leen. */ proyectos: string[]; /** Dónde están Python y Node, para que los comandos corran. */ programas: string[];
  windows: boolean; modelo?: string; /** Está contando qué hace la empresa. */ empezar: boolean;
  /** La conversación que sigue, como la llama ese programa. */ seguir?: string; /** El número de una conversación nueva. */ id: string;
  /** Las reglas y la ficha del agente. */ reglas: string; pedido: string; /** Dónde dejar un archivo que el programa va a leer. */ archivo: string;
};
export type Orden = { args: string[]; env: Record<string, string>; /** Lo que se escribe en el archivo antes de abrirlo. */ guardar?: string; entrada: string };

const barras = (p: string) => p.replace(/\\/g, "/");
const escribe = (e: Encierro) => [...ESCRIBE_SUELTOS, ...(e.empezar ? AL_EMPEZAR : [])];
/** Lo que se le dice a un programa que no separa sus instrucciones del pedido. */
const juntos = (e: Encierro) => (e.seguir ? e.pedido : `<reglas>\n${e.reglas}\n</reglas>\n\n${e.pedido}`);

// ── Codex: los permisos los hace cumplir el sistema operativo ─────────

/** Un texto como lo pide TOML. JSON sirve: escapa lo mismo. */
const t = (s: string) => JSON.stringify(s);
const tabla = (o: [string, string][]) => `{${o.map(([k, v]) => `${t(k)}=${t(v)}`).join(",")}}`;

/** El perfil de permisos. Lo usa también la prueba que se hace antes de dejar elegirlo. */
export function perfilCodex(e: Pick<Encierro, "proyectos" | "programas" | "windows" | "empezar">): string[] {
  const adentro: [string, string][] = [[".", "read"], ...ESCRIBE.map((c): [string, string] => [c, "write"]), ...escribe(e as Encierro).map((c): [string, string] => [c, "write"]),
    ["videos/base", "read"], ...["", "-journal"].map((f): [string, string] => [`datos.db${f}`, "write"]), ["app/.datos", "deny"], [".env", "deny"], ["**/.env", "deny"], ["**/.env.*", "deny"]];
  const fuera = [...e.programas.map((p): [string, string] => [barras(p), "read"]), ...e.proyectos.flatMap((p): [string, string][] => [[barras(p), "read"], ...CLAVES.filter((c) => !c.startsWith(".git/")).map((c): [string, string] => [`${barras(p)}/**/${c}`, "deny"])])];
  return ["-c", 'default_permissions="org"', "-c", 'approval_policy="never"',
    "-c", `permissions.org.filesystem={glob_scan_max_depth=8,":minimal"="read",${fuera.map(([k, v]) => `${t(k)}=${t(v)},`).join("")}":workspace_roots"=${tabla(adentro)}}`,
    ...(e.windows ? ["-c", 'windows.sandbox="mxc"'] : [])];
}

function codex(e: Encierro): Orden {
  const args = ["exec", ...(e.seguir ? ["resume"] : []), "--json", "--ignore-user-config", "--ignore-rules", "--skip-git-repo-check", ...perfilCodex(e), "--web-search", "live",
    ...(e.modelo ? ["-m", e.modelo] : []), ...(e.seguir ? [e.seguir] : []), "-"];
  return { args, env: {}, entrada: juntos(e) };
}

// ── OpenCode: los permisos los hace cumplir él ────────────────────────

/** Una ruta como la escribe OpenCode en sus reglas: desde el .git o, si no hay, desde la raíz del disco. */
const desde = (e: Encierro, p: string) => barras(e.arbol ? path.relative(e.arbol, p) : p.replace(/^[A-Za-z]:/, "").replace(/^[\\/]+/, ""));
export function configOpenCode(e: Encierro) {
  const si = (l: string[]): Record<string, string> => Object.fromEntries(l.map((x) => [x, "allow"])), no = (l: string[]): Record<string, string> => Object.fromEntries(l.map((x) => [x, "deny"]));
  const org = desde(e, e.org), aqui = (c: string) => (org ? `${org}/${c}` : c);
  const de = (o: Record<string, string>) => o;
  const permission = {
    "*": "deny",
    read: de({ "*": "deny", ...si([org || "*", aqui("*"), ...e.proyectos.flatMap((p) => [desde(e, p), `${desde(e, p)}/*`])]),
      ...no([...["datos.db*", "app/.datos/*"].map(aqui), ...CLAVES.flatMap((c) => { const k = c.replace("/**", "/*"); return [k, `*/${k}`]; })]) }),
    // Su buscador no mira estos permisos y enseña lo que hay en un .env: se busca con org.py.
    grep: "deny", glob: "deny", list: "deny", webfetch: "allow", websearch: "allow", todowrite: "allow",
    edit: de({ "*": "deny", ...si([...ESCRIBE.map((c) => aqui(`${c}/*`)), ...escribe(e).map(aqui)]), ...no([aqui("videos/base/*")]) }),
    // Gana la última que coincide: al final va lo que serviría para colar otro comando o escribir en otro lado.
    bash: { "*": "deny", ...si(CORRE), ...no(["*>*", "*<(*", "*$(*", "*`*"]) },
    external_directory: { "*": "deny", ...si(e.proyectos.map((p) => `${barras(p)}/*`)) },
  };
  return { $schema: "https://opencode.ai/config.json", share: "disabled", autoupdate: false, permission, agent: { org: { mode: "primary", description: "Un agente de esta empresa", prompt: e.reglas, permission } }, ...(e.modelo ? { model: e.modelo } : {}) };
}
function openCode(e: Encierro): Orden {
  return { args: ["run", "--format", "json", "--pure", "--agent", "org", ...(e.modelo ? ["--model", e.modelo] : []), ...(e.seguir ? ["--session", e.seguir] : [])],
    guardar: JSON.stringify(configOpenCode(e)), env: { OPENCODE_CONFIG: e.archivo, OPENCODE_DISABLE_AUTOUPDATE: "1", OPENCODE_DISABLE_CLAUDE_CODE: "1", OPENCODE_ENABLE_EXA: "1" }, entrada: e.pedido };
}

// ── Grok: los permisos los hace cumplir él, y él deja leer todo el equipo ─

/** Los patrones de todo comando que no empieza como uno de estos. Hace falta decirlos: lo que Grok solo “no tiene permitido” le corta el trabajo entero, y lo que tiene negado se lo dice y sigue. */
export function otrosComandos(permitidos: string[]): string[] {
  const inicios = permitidos.map((c) => c.replace(/ ?\*$/, "")), salida = new Set<string>();
  for (const i of inicios) for (let n = 0; n < i.length; n++) {
    const hecho = i.slice(0, n), siguen = inicios.filter((x) => x.startsWith(hecho));
    if (siguen.every((x) => x.length > n)) salida.add(`${hecho}[!${[...new Set(siguen.map((x) => x[n]))].join("")}]*`);
  }
  for (const i of inicios) salida.add(`${i}[! ]*`);
  return [...salida];
}
/** Los patrones que cubren todo el equipo menos estas carpetas. Grok no sabe decir “solo aquí”, así que se niega letra por letra lo que se aparta del camino. */
export function fueraDe(rutas: string[], windows: boolean): string[] {
  const caminos = rutas.map((r) => barras(r).replace(/\/+$/, "").split("/"));
  /** Cualquier letra menos esas. El guion va al final y el corchete al principio, o se leerían como otra cosa. Una ruta con otras mayúsculas queda negada: en Windows es la misma, pero así no se cuela nada. */
  const menos = (l: string[]) => `[!${l.filter((x) => x === "]").join("")}${l.filter((x) => x !== "]" && x !== "-").join("")}${l.includes("-") ? "-" : ""}]`;
  const exacto = (n: string) => n.replace(/[*?[\]{}!\\]/g, "?");
  const salida = new Set<string>();
  /** Todo lo que cuelga de `antes` y no lleva a ninguna de las carpetas. */
  const niega = (antes: string, resto: string[][]) => {
    if (resto.some((r) => !r.length)) return; // Aquí ya empieza una de ellas: todo lo de adentro vale.
    salida.add(antes.replace(/\/$/, "") || "/"); // La carpeta de arriba tampoco: se vería qué más hay.
    const nombres = [...new Set(resto.map((r) => r[0]))];
    const agrega = (p: string) => { salida.add(`${antes}${p}`); salida.add(`${antes}${p}/**`); };
    const mira = (hecho: string, suyos: string[]) => {
      const i = suyos[0].slice(0, hecho.length).length, siguen = suyos.filter((n) => n.length > i), siguientes = [...new Set(siguen.map((n) => n[i]))];
      const previo = nombres.length === 1 ? "?".repeat(i) : exacto(hecho);
      if (i && siguen.length === suyos.length) agrega(previo);
      agrega(siguientes.length ? `${previo}${menos(siguientes)}*` : `${previo}?*`);
      for (const c of siguientes) mira(hecho + c, siguen.filter((n) => n[i] === c));
    };
    mira("", nombres);
    for (const n of nombres) niega(`${antes}${nombres.length === 1 ? "*" : exacto(n)}/`, resto.filter((r) => r[0] === n).map((r) => r.slice(1)));
  };
  if (windows) {
    const discos = [...new Set(caminos.map((c) => c[0][0].toLowerCase()))];
    salida.add(`[!${discos.map((d) => d + d.toUpperCase()).join("")}]:/**`); salida.add("/**");
    for (const d of discos) niega(`[${d}${d.toUpperCase()}]:/`, caminos.filter((c) => c[0][0].toLowerCase() === d).map((c) => c.slice(1)));
  } else niega("/", caminos.map((c) => c.slice(1)));
  return [...salida];
}
function grok(e: Encierro): Orden {
  const org = barras(e.org), aqui = (c: string) => `${org}/${c}`;
  const permitir = [`Read(${org}/**)`, ...e.proyectos.map((p) => `Read(${barras(p)}/**)`), "WebSearch", "WebFetch", ...ESCRIBE.map((c) => `Edit(${aqui(c)}/**)`), ...escribe(e).map((c) => `Edit(${aqui(c)})`), ...CORRE.map((c) => `Bash(${c})`)];
  // Lo que no está permitido ya no se escribe; se niega además lo que un agente podría intentar, para que se lo digan y siga con lo suyo.
  const ajeno = ["*", ...["app", "scripts", "plantillas", "videos/base", ".claude", ".githooks", ".github", "docs", "copia", "empresa/agentes", "empresa/ejemplos"].map((c) => `${c}/**`), ...["contacto.md", "modelos.json", "rutinas.json", "proyectos.json", "remitente.json", "ritmo.json"].map((n) => `empresa/${n}`), ...(e.empezar ? [] : AL_EMPEZAR)];
  const negar = [...fueraDe([e.org, ...e.proyectos], e.windows).map((p) => `Read(${p})`), ...otrosComandos(CORRE).map((c) => `Bash(${c})`), ...ajeno.map((c) => `Edit(${aqui(c)})`), ...e.proyectos.map((p) => `Edit(${barras(p)}/**)`),
    ...["**/.env", "**/.env.*", aqui("app/.datos/**"), aqui("datos.db*"), ...CLAVES.filter((c) => !c.startsWith(".env")).map((c) => `**/${c}`)].map((p) => `Read(${p})`), "MCPTool"];
  return { args: ["--prompt-file", e.archivo, "--output-format", "streaming-messages-json", "--permission-mode", "dontAsk", "--tools", "read_file,list_dir,search_replace,write,run_terminal_cmd,web_search,web_fetch,todo_write", "--no-subagents", "--no-memory", "--no-auto-update", ...(e.windows ? [] : ["--sandbox", "strict"]),
    ...(e.modelo ? ["-m", e.modelo] : []), ...(e.seguir ? ["--resume", e.seguir] : ["--session-id", e.id]), ...permitir.flatMap((r) => ["--allow", r]), ...negar.flatMap((r) => ["--deny", r])],
    guardar: juntos(e), env: { GROK_CLAUDE_HOOKS_ENABLED: "0", GROK_CLAUDE_MCPS_ENABLED: "0", GROK_CURSOR_HOOKS_ENABLED: "0", GROK_CURSOR_MCPS_ENABLED: "0", GROK_CLAUDE_AGENTS_ENABLED: "0", GROK_CLAUDE_RULES_ENABLED: "0", GROK_CLAUDE_SKILLS_ENABLED: "0", GROK_CURSOR_SKILLS_ENABLED: "0", GROK_CURSOR_RULES_ENABLED: "0" }, entrada: "" };
}

export const ordenDe = (m: Exclude<MotorId, "claude">, e: Encierro): Orden => ({ codex, opencode: openCode, grok })[m](e);
/** Dónde vive un programa, para dejarlo leer: su carpeta. */
export const carpetaDelPrograma = (p: string) => barras(path.dirname(p));
