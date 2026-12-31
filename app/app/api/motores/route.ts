import { esMotor } from "@/lib/motores";
import { elegirModeloDelMotor, elegirMotor, motores } from "@/lib/servidor/org";
import { Aviso } from "@/lib/servidor/py";
import { responder } from "@/lib/servidor/respuesta";

export const dynamic = "force-dynamic";
export const GET = () => responder(() => motores());
export const POST = (req: Request) => responder(async () => {
  const { motor, modelo } = await req.json();
  if (!esMotor(motor)) throw new Aviso("No conozco ese programa.");
  return modelo === undefined ? elegirMotor(motor) : elegirModeloDelMotor(motor, String(modelo));
});
