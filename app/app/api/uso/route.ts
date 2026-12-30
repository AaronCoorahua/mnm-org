import { responder } from "@/lib/servidor/respuesta";
import { uso } from "@/lib/servidor/uso";

export const dynamic = "force-dynamic";
export const GET = () => responder(async () => ({ uso: await uso() }));
