import "server-only";
import { persona } from "../agentes";
import { DEL_PLAN } from "../frases";
import { anteriores, columna, porAprobar } from "../plan";
import type { Org, Tarea } from "../tipos";
import { escribirTarea, org } from "./org";
import { Aviso } from "./py";
import { detalle, lanzar } from "./trabajos";

/** Lo que recibe el agente: su encargo y lo que dejaron listo los que iban antes. Así se pasan el trabajo. */
function encargo(t: Tarea, todas: Tarea[]) {
  // Al Editor solo le llega lo que aprobaste al leer la tarea, no lo que contestaron otros.
  const previas = (t.para === "editor" ? [] : anteriores(t, todas)).map((x) => {
    const hecho = x.trabajo ? detalle(x.trabajo) : undefined;
    const archivos = hecho?.archivos.filter((a) => !/\/imagenes\//.test(a)) ?? [];
    return [`- ${persona(x.para).nombre === "Tú" ? "Dirección" : persona(x.para).nombre}: ${x.tarea}${x.estado === "hecho" ? "" : " (todavía sin terminar)"}.`, x.nota && `  Nota: ${x.nota}`, x.para === "direccion" && x.resultado && `  Qué pasó: ${x.resultado}`, archivos.length && `  Dejó: ${archivos.join(", ")}`, hecho?.respuesta && `  Contestó: ${hecho.respuesta.slice(0, 1200)}`].filter(Boolean).join("\n");
  });
  return `${t.pedido || t.tarea}${DEL_PLAN} tarea ${t.id}, “${t.tarea}”, para el ${t.fin}. Si ves que ya está hecha, en todo o en parte, no la repitas: dilo y haz solo lo que falte.${t.nota ? `\nNota: ${t.nota}` : ""}${previas.length ? `\nLo que va antes:\n${previas.join("\n")}` : ""}`;
}

/** Lo que muestra la app, con el plan al día: si el agente de una tarea ya terminó, queda escrito para que también lo sepan los demás. */
export async function alDia(): Promise<Org> {
  const o = await org();
  for (const t of o.tareas) {
    const trabajo = detalle(t.trabajo), estado = columna(t, trabajo ? [trabajo] : []);
    if (estado === t.estado) continue;
    // Lo que logró queda en el plan, que es lo que leen los demás agentes.
    const logro = estado === "por_revisar" && t.para !== "direccion" && trabajo?.respuesta ? { resultado: trabajo.respuesta.slice(0, 400) } : {};
    await escribirTarea("cambia", t.id, { estado, ...logro });
    Object.assign(t, { estado }, logro);
  }
  return o;
}

// En global: la rutina y el botón pueden venir de partes distintas del servidor y tienen que hacer la misma fila.
const fila = globalThis as unknown as { turnoOrg?: Promise<unknown> };
/** Pone a trabajar a los agentes de esas tareas. Si no entran todas a la vez, empieza las que puede y avisa. De un clic a la vez: un doble clic no las lanza dos veces. */
export function empezar(ids: string[], solo = false) {
  const r = (fila.turnoOrg ?? Promise.resolve()).then(() => arrancar(ids, solo));
  fila.turnoOrg = r.catch(() => {});
  return r;
}

async function arrancar(ids: string[], solo: boolean) {
  const { tareas } = await org();
  const empezaron: string[] = [];
  let aviso: string | undefined;
  for (const id of ids) {
    const t = tareas.find((x) => x.id === id);
    if (!t) { aviso = "Esa tarea ya no existe."; continue; }
    if (t.para === "direccion") { aviso = "Esa te toca a ti."; continue; }
    if (solo && porAprobar(t)) { aviso = "Primero tienes que aprobarla."; continue; }
    if (t.trabajo && columna(t, [detalle(t.trabajo)].flatMap((x) => x ?? [])) === "en_marcha") { aviso = "Ya está en marcha."; continue; }
    try {
      const trabajo = lanzar(encargo(t, tareas), t.para, undefined, solo);
      empezaron.push(id);
      await escribirTarea("cambia", id, { estado: "en_marcha", trabajo });
    } catch (e) {
      if (!(e instanceof Aviso)) throw e;
      aviso = e.message;
      if (t.para !== "editor") break; // El Editor hace un cambio a la vez; los demás no lo esperan.
    }
  }
  if (!empezaron.length && aviso) throw new Aviso(aviso);
  return { empezaron, aviso };
}

/** Le contestaste al agente de una tarea sin terminar: vuelve a estar en marcha. */
export async function retomar(antes: string, trabajo: string) {
  const t = (await org()).tareas.find((x) => x.trabajo === antes && x.estado !== "hecho");
  if (t) await escribirTarea("cambia", t.id, { estado: "en_marcha", trabajo });
}
