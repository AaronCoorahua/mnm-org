import "server-only";
import { nombreArchivo } from "../frases";
import { duenio, sinRepetir } from "../plan";
import type { Pase, Persona } from "../tipos";
import { org } from "./org";
import { detalle, listar } from "./trabajos";

const PIDIO = /^Le pidió ayuda a (\w+)$/;

/** Lo que de verdad se pasaron, sacado de lo que cada uno leyó y escribió. Nada de esto lo cuentan los agentes. */
export async function pases(): Promise<Pase[]> {
  const ps: Pase[] = [];
  for (const { id } of listar()) for (const turno of detalle(id)?.turnos ?? []) for (const p of turno.pasos) {
    if (p.fallo || p.agente === "editor") continue; // Lee y cambia código, no lo que hacen los demás.
    const base = { t: p.t, trabajo: id };
    const a = PIDIO.exec(p.texto)?.[1];
    if (p.tipo === "pidio" && a && a in { ventas: 1, growth: 1, video: 1, finanzas: 1, operaciones: 1, producto: 1 }) ps.push({ ...base, de: p.agente, a: a as Persona, que: "Un encargo" });
    if (!p.ruta || (p.tipo !== "leyo" && p.tipo !== "escribio")) continue;
    const video = p.agente === "video" && p.tipo === "escribio" && /^videos\/([\w-]+)\/index\.html$/.exec(p.ruta)?.[1];
    if (video) { ps.push({ ...base, de: "video", a: "direccion", que: `Video ${video.replace(/-/g, " ")}` }); continue; }
    const de = duenio(p.ruta), que = nombreArchivo(p.ruta);
    if (p.tipo === "escribio" && p.ruta.startsWith("bandeja/")) ps.push({ ...base, de: p.agente, a: "direccion", que, ruta: p.ruta });
    else if (de && de !== p.agente) ps.push({ ...base, ...(p.tipo === "leyo" ? { de, a: p.agente } : { de: p.agente, a: de }), que, ruta: p.ruta });
  }
  const { tareas } = await org();
  for (const t of tareas) if (t.pide !== t.para) ps.push({ de: t.pide, a: t.para, que: t.tarea, t: Date.parse(t.creada) || Date.parse(t.inicio), tarea: t.id });
  return sinRepetir(ps).slice(0, 300);
}
