import { firmar, guardarBorrador, moverBorrador } from "@/lib/servidor/org";
import { despertar } from "@/lib/servidor/reloj";
import { responder } from "@/lib/servidor/respuesta";
import { Aviso } from "@/lib/servidor/py";

export const POST = (req: Request) => responder(async () => {
  const { accion, archivo, cuerpo, asunto, firma } = await req.json();
  if (typeof archivo !== "string") throw new Aviso("Falta decir qué borrador.");
  if (accion === "guardar" && typeof cuerpo === "string" && cuerpo.trim()) await guardarBorrador(archivo, cuerpo, typeof asunto === "string" ? asunto : undefined);
  else if (accion === "enviado" || accion === "descartar" || accion === "restaurar") { await moverBorrador(accion, archivo); despertar(); }
  else if (accion === "firmar") await firmar(archivo, { nombre: String(firma?.nombre ?? ""), telefono: String(firma?.telefono ?? ""), linkedin: String(firma?.linkedin ?? "") });
  else throw new Aviso("No puedo guardar un borrador vacío.");
});
