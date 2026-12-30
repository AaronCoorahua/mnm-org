import { pases } from "@/lib/servidor/equipo";
import { responder } from "@/lib/servidor/respuesta";

export const dynamic = "force-dynamic";
export const GET = () => responder(pases);
