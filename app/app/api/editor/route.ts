import { decidir, diferencia, editor } from "@/lib/servidor/editor";
import { responder } from "@/lib/servidor/respuesta";

export const dynamic = "force-dynamic";
export const GET = (req: Request) => responder(() => (new URL(req.url).searchParams.has("lineas") ? { lineas: diferencia() } : editor()));
export const POST = (req: Request) => responder(async () => decidir(String((await req.json()).accion)));
