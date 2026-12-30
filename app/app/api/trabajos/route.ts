import { AGENTES } from "@/lib/agentes";
import { retomar } from "@/lib/servidor/plan";
import { responder } from "@/lib/servidor/respuesta";
import { Aviso } from "@/lib/servidor/py";
import { lanzar, listar } from "@/lib/servidor/trabajos";

export const dynamic = "force-dynamic";
export const GET = () => responder(() => listar());
export const POST = (req: Request) => responder(async () => {
  const { texto, agente, seguir } = await req.json();
  if (typeof texto !== "string") throw new Aviso("Escribe qué necesitas.");
  const quien = AGENTES.find((a) => a.id === agente)?.id, sigue = typeof seguir === "string" ? seguir : undefined;
  const id = lanzar(texto, quien, sigue);
  if (sigue) await retomar(sigue, id);
  return { id };
});
