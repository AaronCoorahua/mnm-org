import { cambiarPieza, nuevaPieza } from "@/lib/servidor/org";
import { Aviso } from "@/lib/servidor/py";
import { despertar } from "@/lib/servidor/reloj";
import { responder } from "@/lib/servidor/respuesta";

/** Los cambios que hace la persona en el calendario. Qué se acepta, y la tarea de cada pieza, es cosa de scripts/datos.py. */
export const POST = (req: Request) => responder(async () => {
  const { accion, id, datos } = await req.json();
  if (accion === "nueva") return { id: await nuevaPieza(String(datos?.gancho ?? "")) };
  if (accion !== "cambia") throw new Aviso("No sé hacer eso.");
  await cambiarPieza(String(id), datos ?? {});
  despertar();
});
