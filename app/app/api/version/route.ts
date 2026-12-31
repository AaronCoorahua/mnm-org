import { responder } from "@/lib/servidor/respuesta";
import { version } from "@/lib/servidor/rutas";

export const dynamic = "force-dynamic";
export const GET = () => responder(() => ({ version: version() }));
