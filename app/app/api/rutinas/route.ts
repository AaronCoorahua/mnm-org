import { responder } from "@/lib/servidor/respuesta";
import { ajustar, automatico, correr } from "@/lib/servidor/rutinas";

export const dynamic = "force-dynamic";
export const GET = () => responder(() => automatico());
export const POST = (req: Request) => responder(async () => {
  const p = await req.json();
  return p.accion === "correr" ? correr(String(p.id)) : ajustar(p);
});
