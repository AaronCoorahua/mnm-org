import { responder } from "@/lib/servidor/respuesta";
import { transcribir } from "@/lib/servidor/voz";

export const POST = (req: Request) => responder(async () => ({ texto: await transcribir(await req.arrayBuffer(), req.headers.get("content-type") ?? "") }));
