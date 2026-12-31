import "server-only";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { AGENTES } from "../agentes";
import { MODELOS } from "../modelos";
import type { AgenteId } from "../tipos";
import { Aviso } from "./py";
import { ORG } from "./rutas";

// Lo que cada empresa cambia de sus agentes vive en empresa/. Las fichas de .claude/agents son del programa y se actualizan con git pull: aquí solo se leen.
const ELEGIDOS = path.join(ORG, "empresa", "modelos.json");
const rutaPropias = (id: string) => path.join(ORG, "empresa", "agentes", `${id}.md`);

function ficha(id: string): { datos: Record<string, string>; cuerpo: string } {
  const t = readFileSync(id === "manu" ? path.join(ORG, "CLAUDE.md") : path.join(ORG, ".claude", "agents", `${id}.md`), "utf8").replace(/\r\n/g, "\n");
  const [todo = "", cabecera = ""] = /^---\n([\s\S]*?)\n---\n/.exec(t) ?? [];
  return { datos: Object.fromEntries(cabecera.split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()])), cuerpo: t.slice(todo.length).trim() };
}
const deFabrica = (id: string) => ficha(id).datos.model ?? "claude-sonnet-5-6";
function elegidos(): Record<string, string> { try { return JSON.parse(readFileSync(ELEGIDOS, "utf8")) ?? {}; } catch { return {}; } }

export const modeloDe = (id: string) => elegidos()[id] || deFabrica(id);
export const modelos = () => Object.fromEntries(AGENTES.map((a) => [a.id, modeloDe(a.id)])) as Record<AgenteId, string>;
/** Elegir el que trae de fábrica es no elegir: así, si una versión nueva lo cambia, también le llega. */
export function guardarModelo(id: string, modelo: string) {
  if (!MODELOS.some((m) => m.id === modelo)) throw new Aviso("No conozco ese modelo.");
  const otros = Object.fromEntries(Object.entries(elegidos()).filter(([k]) => k !== id));
  writeFileSync(ELEGIDOS, `${JSON.stringify(modelo === deFabrica(id) ? otros : { ...otros, [id]: modelo }, null, 2)}\n`);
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

/** Lo que se agrega a las instrucciones de un agente al lanzarlo: dónde está el proyecto y lo que le pide la empresa. La ruta va aquí, completa, porque un modelo ligero no llega a buscarla por su cuenta. */
const extra = (id: string, carpetas: string[]) => {
  const { propias } = instrucciones(id);
  return [
    carpetas.length && `## El proyecto de esta empresa\nLo que vendemos está en ${carpetas.map((c) => `\`${c}\``).join(", ")}. Cuando necesites saber qué hace, cómo se usa o si algo ya existe, búscalo ahí antes de decir que no lo sabes: primero su README y su docs/, después el código. Solo se lee. La carpeta \`app/\` donde estás es el programa de MNM Org, no lo que vendemos.`,
    propias && `## Lo que pide esta empresa\nSi choca con tus instrucciones, gana esto. Las reglas de CLAUDE.md siguen valiendo.\n\n${propias}`,
  ].filter(Boolean).join("\n\n");
};
/** Lo de Coordinación, que no tiene ficha: va junto al pedido. */
export const extraDeManu = (carpetas: string[]) => extra("manu", carpetas);
/** Los agentes que trabajan distinto a su ficha, como los lee `claude --agents`. Le gana a la ficha, también cuando a ese agente lo llama otro. */
export function cambiados(carpetas: string[]): string | undefined {
  const hay = AGENTES.filter((a) => a.id !== "manu").flatMap(({ id }) => {
    const { datos, cuerpo } = ficha(id), mas = extra(id, carpetas), model = modeloDe(id);
    if (!mas && model === datos.model) return [];
    return [[id, { description: datos.description, tools: datos.tools.split(/, */), model, prompt: [cuerpo, mas].filter(Boolean).join("\n\n") }]];
  });
  return hay.length ? JSON.stringify(Object.fromEntries(hay)) : undefined;
}
