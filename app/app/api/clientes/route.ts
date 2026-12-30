import { anotar, borrarNota, cambiarCliente, nuevaCliente } from "@/lib/servidor/org";
import { responder } from "@/lib/servidor/respuesta";
import { avisar } from "@/lib/servidor/reloj";
import { escucha } from "@/lib/servidor/rutinas";
import { Aviso } from "@/lib/servidor/py";

/** Los cambios que hace la persona en sus clientes. Qué se acepta lo comprueba scripts/datos.py. */
export const POST = (req: Request) => responder(async () => {
  const { accion, id, datos } = await req.json();
  if (accion === "nueva") return { id: await nuevaCliente(String(datos?.empresa ?? "")) };
  if (accion === "cambia") return void (await cambiarCliente(String(id), datos ?? {}));
  if (accion === "anota") {
    const que = String(datos?.que ?? ""), nota = await anotar({ cliente: String(id), que, tipo: datos?.tipo ?? "nota", fecha: datos?.fecha && String(datos.fecha) });
    // Con fecha es algo que se quitó y vuelve: ya se leyó.
    const leera = !datos?.fecha && escucha();
    if (leera) avisar({ donde: `En el historial del cliente ${id}, anotación ${nota} (${datos?.tipo ?? "nota"})`, texto: que });
    return { id: nota, leera };
  }
  if (accion === "borra") return void (await borrarNota(String(id)));
  throw new Aviso("No sé hacer eso.");
});
