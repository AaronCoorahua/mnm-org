import { AGENTES } from "@/lib/agentes";
import { cambiarLeccion, detalleAgente, guardarInstrucciones, guardarModelo } from "@/lib/servidor/org";
import { responder } from "@/lib/servidor/respuesta";
import { Aviso } from "@/lib/servidor/py";

export const dynamic = "force-dynamic";
type C = { params: Promise<{ id: string }> };
const conocido = async ({ params }: C) => {
  const { id } = await params;
  if (!AGENTES.some((a) => a.id === id)) throw new Aviso("No conozco a ese agente.");
  return id;
};
export const GET = (_: Request, c: C) => responder(async () => detalleAgente(await conocido(c)));
export const PUT = (req: Request, c: C) => responder(async () => {
  const { propias, modelo, leccion, estado } = await req.json(), id = await conocido(c);
  if (leccion !== undefined) return cambiarLeccion(String(leccion), estado === "activa" ? "activa" : "retirada");
  return modelo === undefined ? guardarInstrucciones(id, String(propias ?? "")) : guardarModelo(id, String(modelo));
});
