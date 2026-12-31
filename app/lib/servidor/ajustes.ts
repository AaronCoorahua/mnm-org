import "server-only";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { AGENTES } from "../agentes";
import { MODELOS } from "../modelos";
import { MOTORES, esMotor, modeloValido, motor, type MotorId } from "../motores";
import type { AgenteId, MotorVista } from "../tipos";
import { COMO_TRABAJAR, partes } from "./encargo";
import { instalados, noSirve } from "./motores";
import { Aviso, aprendido } from "./py";
import { ORG } from "./rutas";

// Lo que cada empresa cambia de sus agentes vive en empresa/. Las fichas de .claude/agents son del programa y se actualizan con git pull: aquí solo se leen.
const ELEGIDOS = path.join(ORG, "empresa", "modelos.json");
const rutaPropias = (id: string) => path.join(ORG, "empresa", "agentes", `${id}.md`);

const ficha = (id: string) => partes(readFileSync(id === "manu" ? path.join(ORG, "CLAUDE.md") : path.join(ORG, ".claude", "agents", `${id}.md`), "utf8"));
const deFabrica = (id: string) => ficha(id).datos.model ?? "claude-sonnet-5-6";
function elegidos(): Record<string, string> { try { return JSON.parse(readFileSync(ELEGIDOS, "utf8")) ?? {}; } catch { return {}; } }

// En ese archivo, por agente: un modelo de Claude o el nombre de otro programa. En `todos`, con qué trabaja el equipo. En el nombre de un programa, qué modelo usa.
const esClaude = (m: string) => MODELOS.some((x) => x.id === m);
export const modeloDe = (id: string) => { const m = elegidos()[id]; return m && esClaude(m) ? m : deFabrica(id); };
/** Lo que usa cada uno: su modelo de Claude o el nombre de otro programa. */
export const modelos = () => Object.fromEntries(AGENTES.map((a) => { const m = motorDe(a.id); return [a.id, m === "claude" ? modeloDe(a.id) : m]; })) as Record<AgenteId, string>;
/** Con qué trabaja el equipo cuando nadie eligió otra cosa para un agente. Sin elección es Claude; si no está y hay otro, ese. */
export function motorGeneral(): MotorId {
  const m = elegidos().todos;
  if (esMotor(m)) return m;
  const hay = instalados();
  return hay.includes("claude") ? "claude" : hay[0] ?? "claude";
}
export function motorDe(id: string): MotorId { const m = elegidos()[id]; return esMotor(m) ? m : m && esClaude(m) ? "claude" : motorGeneral(); }
export const modeloDelMotor = (m: MotorId) => { const x = elegidos()[m]; return x && modeloValido(x) ? x : undefined; };

function guardarElegidos(cambio: Record<string, string | undefined>) {
  writeFileSync(ELEGIDOS, `${JSON.stringify(Object.fromEntries(Object.entries({ ...elegidos(), ...cambio }).filter(([, v]) => v)), null, 2)}\n`);
}
const comprobar = async (m: MotorId) => { const mal = await noSirve(m); if (mal) throw new Aviso(mal); };
/** Con qué trabaja un agente: un modelo de Claude, otro programa o, vacío, lo mismo que el equipo. */
export async function guardarModelo(id: string, modelo: string) {
  if (esMotor(modelo) && modelo !== "claude") await comprobar(modelo);
  else if (modelo && !esClaude(modelo)) throw new Aviso("No conozco ese modelo.");
  // Elegir el que trae de fábrica es no elegir: así, si una versión nueva lo cambia, también le llega.
  const general = motorGeneral();
  guardarElegidos({ [id]: modelo === general || (modelo === deFabrica(id) && general === "claude") ? undefined : modelo });
}
export async function guardarMotor(m: MotorId) { await comprobar(m); guardarElegidos({ todos: m }); }
export function guardarModeloDelMotor(m: MotorId, modelo: string) {
  const x = modelo.trim();
  if (m === "claude") throw new Aviso("El modelo de Claude se elige en cada agente.");
  if (x && !modeloValido(x)) throw new Aviso(`Eso no parece un modelo. Se escribe como ${motor(m).ejemplo}.`);
  guardarElegidos({ [m]: x });
}
export async function motores(): Promise<MotorVista[]> {
  const hay = instalados(), general = motorGeneral();
  return Promise.all(MOTORES.map(async (m) => ({ id: m.id, instalado: hay.includes(m.id), motivo: hay.includes(m.id) ? await noSirve(m.id) : undefined, modelo: modeloDelMotor(m.id) ?? "", general: m.id === general, agentes: AGENTES.filter((a) => motorDe(a.id) === m.id).map((a) => a.id) })));
}

/** Las instrucciones con las que viene un agente y las que le sumó la empresa. */
export const instrucciones = (id: string) => ({ base: ficha(id).cuerpo, propias: existsSync(rutaPropias(id)) ? readFileSync(rutaPropias(id), "utf8").trim() : "" });
export function guardarPropias(id: string, texto: string) {
  const t = texto.trim();
  if (t.length > 8000) throw new Aviso("Es muy largo: caben 8000 letras. Guarda lo demás en un archivo y dile dónde está.");
  if (!t) return rmSync(rutaPropias(id), { force: true });
  mkdirSync(path.dirname(rutaPropias(id)), { recursive: true });
  writeFileSync(rutaPropias(id), `${t}\n`);
}

/** Lo que se agrega a las instrucciones de un agente al lanzarlo: dónde está el proyecto, lo que le pide la empresa y lo que aprendió. La ruta va aquí, completa, porque un modelo ligero no llega a buscarla por su cuenta. */
const extra = (id: string, carpetas: string[], sabe = aprendido()) => {
  const { propias } = instrucciones(id), lecciones = sabe[id] ?? [];
  return [
    carpetas.length && `## El proyecto de esta empresa\nLo que vendemos está en ${carpetas.map((c) => `\`${c}\``).join(", ")}. Cuando necesites saber qué hace, cómo se usa o si algo ya existe, búscalo ahí antes de decir que no lo sabes: primero su README y su docs/, después el código. Solo se lee. La carpeta \`app/\` donde estás es el programa de MNM Org, no lo que vendemos.`,
    propias && `## Lo que pide esta empresa\nSi choca con tus instrucciones, gana esto. Las reglas de CLAUDE.md siguen valiendo.\n\n${propias}`,
    lecciones.length && `## Lo que aprendiste trabajando aquí\nSale de lo que Dirección corrigió y de lo que funcionó. Síguelo, salvo que choque con las reglas de CLAUDE.md o con lo que pide esta empresa.\n${lecciones.map((l) => `- ${l}`).join("\n")}`,
  ].filter(Boolean).join("\n\n");
};
/** Lo de Coordinación, que no tiene ficha: va junto al pedido. */
export const extraDeManu = (carpetas: string[]) => extra("manu", carpetas);
/** Los agentes que trabajan distinto a su ficha, como los lee `claude --agents`. Le gana a la ficha, también cuando a ese agente lo llama otro. */
export function cambiados(carpetas: string[]): string | undefined {
  const sabe = aprendido();
  const hay = AGENTES.filter((a) => a.id !== "manu").flatMap(({ id }) => {
    const { datos, cuerpo } = ficha(id), mas = extra(id, carpetas, sabe), model = modeloDe(id);
    if (!mas && model === datos.model) return [];
    return [[id, { description: datos.description, tools: datos.tools.split(/, */), model, prompt: [cuerpo, mas].filter(Boolean).join("\n\n") }]];
  });
  return hay.length ? JSON.stringify(Object.fromEntries(hay)) : undefined;
}
/** Todo lo que un programa que no es Claude necesita saber antes del pedido: Claude lo lee solo de sus archivos. */
export function reglasPara(id: string, carpetas: string[]): string {
  const local = path.join(ORG, "CLAUDE.local.md");
  return [ficha("manu").cuerpo, existsSync(local) && readFileSync(local, "utf8").trim(), COMO_TRABAJAR, id === "manu" ? "# Tú eres Coordinación" : `# Tú eres ${AGENTES.find((a) => a.id === id)!.nombre} (\`${id}\`)\n\n${ficha(id).cuerpo}`, extra(id, carpetas)].filter(Boolean).join("\n\n");
}
