/** Lo que se le entrega a un programa que no conoce los comandos, los agentes ni el CLAUDE.md de esta carpeta. Puro: recibe textos. */

/** La cabecera de un archivo de .claude y lo que sigue. */
export function partes(texto: string): { datos: Record<string, string>; cuerpo: string } {
  const t = texto.replace(/\r\n/g, "\n"), [todo = "", cabecera = ""] = /^---\n([\s\S]*?)\n---\n/.exec(t) ?? [];
  return { datos: Object.fromEntries(cabecera.split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()])), cuerpo: t.slice(todo.length).trim() };
}

/** Un comando como lo expande Claude: con lo que se escribió en su lugar y con el resultado de sus consultas a org.py ya puesto. */
export function expandir(skill: string, escrito: string, consulta: (args: string[]) => string): string {
  const { cuerpo } = partes(skill);
  const listo = cuerpo.replace(/^!`python scripts\/org\.py ((?:estado|lista [a-z_]+))`$/gm, (_, c: string) => consulta(c.split(" ")).trim());
  return listo.includes("$ARGUMENTS") ? listo.split("$ARGUMENTS").join(escrito) : escrito ? `${listo}\n\n${escrito}` : listo;
}

/** Lo que cambia por no ser Claude quien lee las instrucciones. */
export const COMO_TRABAJAR = `## Cómo trabajas aquí
Las reglas de esta carpeta se escribieron para Claude Code. Tú las sigues igual, con estas diferencias:
- Donde digan Read, Write, Edit, Grep o Glob, usa tus herramientas de leer, escribir y buscar. Para buscar texto en los archivos o en el proyecto enlazado: \`python scripts/org.py buscar "texto"\`, con \`--en carpeta\` si sabes dónde; \`--nombres si\` busca por nombre, como \`"*.md"\`.
- En la consola solo corren los comandos de \`python scripts/org.py\` y \`node scripts/video.mjs\` que dicen tus instrucciones, de a uno por llamada: sin juntarlos con ; ni | ni && y sin mandar el resultado a un archivo con >.
- No puedes lanzar a otro agente. Si un paso pide lanzarlos, haz tú la parte de cada uno, una tras otra, leyendo antes su ficha en \`.claude/agents/<nombre>.md\`. Lo que no entre hoy va como tarea para él.
- Una técnica se abre leyendo \`.claude/skills/<nombre>/SKILL.md\`.
- Si algo se te niega, no busques otro camino: sigue con lo demás y dilo al final.`;
