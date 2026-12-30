import { responder } from "@/lib/servidor/respuesta";
import { Aviso } from "@/lib/servidor/py";
import { detalle, detener, ocultar, verlo } from "@/lib/servidor/trabajos";

export const dynamic = "force-dynamic";
type C = { params: Promise<{ id: string }> };
export const GET = (_: Request, { params }: C) => responder(async () => {
  const d = detalle((await params).id);
  if (!d) throw new Aviso("No encuentro ese trabajo.");
  return d;
});
export const PATCH = (req: Request, { params }: C) => responder(async () => {
  const { accion } = await req.json(), { id } = await params;
  if (accion === "detener") detener(id);
  else if (accion === "ocultar" || accion === "mostrar") ocultar(id, accion === "ocultar");
  else if (accion === "visto") verlo(id);
  else throw new Aviso("No sé hacer eso.");
});
