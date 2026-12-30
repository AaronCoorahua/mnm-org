import { escribirTarea, org } from "@/lib/servidor/org";
import { empezar } from "@/lib/servidor/plan";
import { despierta } from "@/lib/plan";
import { responder } from "@/lib/servidor/respuesta";
import { Aviso } from "@/lib/servidor/py";
import { avisar, despertar } from "@/lib/servidor/reloj";
import { escucha } from "@/lib/servidor/rutinas";
import { verlo } from "@/lib/servidor/trabajos";

export const POST = (req: Request) => responder(async () => {
  const { accion, id, ids, datos } = await req.json();
  if (accion === "empezar" && Array.isArray(ids)) return empezar(ids.map(String));
  if (accion === "nueva") return { id: await escribirTarea("nueva", String(datos?.tarea ?? ""), { ...datos, tarea: undefined }) };
  if (accion === "cambia" || accion === "quita") {
    // Dar por buena una tarea es haber leído lo que contestó su agente.
    const o = accion === "quita" || datos?.estado === "hecho" || datos?.resultado?.trim() ? await org() : undefined;
    const t = o?.tareas.find((x) => x.id === String(id));
    const trabajo = accion === "quita" || datos?.estado === "hecho" ? t?.trabajo : undefined;
    await escribirTarea(accion, String(id), accion === "cambia" ? datos : undefined);
    if (trabajo) verlo(trabajo);
    // Lo que escribes en tu tarea puede traer un pedido para otro: lo lee Coordinación.
    const nuevo = accion === "cambia" && t?.para === "direccion" && typeof datos?.resultado === "string" && datos.resultado.trim() !== t.resultado ? datos.resultado.trim() : "";
    const leera = Boolean(nuevo) && escucha();
    if (leera) avisar({ donde: `En la tarea ${t!.id}, “${t!.tarea}”`, texto: nuevo });
    else if (datos?.estado === "hecho") despertar();
    return { leera, sigue: o && accion === "cambia" && datos?.estado === "hecho" ? despierta(String(id), o.tareas, o.hoy) : [] };
  }
  throw new Aviso("No sé hacer eso.");
});
