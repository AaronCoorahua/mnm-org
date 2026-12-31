import { enlazar, proyectos, quitar } from "@/lib/servidor/proyectos";
import { responder } from "@/lib/servidor/respuesta";

export const dynamic = "force-dynamic";
export const GET = () => responder(() => proyectos());
export const POST = (req: Request) => responder(async () => {
  const p = await req.json();
  return p.accion === "quitar" ? quitar(String(p.ruta)) : enlazar(String(p.ruta ?? ""));
});
