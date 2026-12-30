import { ejemplo } from "@/lib/servidor/org";
import { alDia } from "@/lib/servidor/plan";
import { Aviso } from "@/lib/servidor/py";
import { responder } from "@/lib/servidor/respuesta";

export const dynamic = "force-dynamic";
export const GET = () => responder(alDia);
/** Pone o quita la empresa inventada con la que se puede mirar la app. */
export const POST = (req: Request) => responder(async () => {
  const { ejemplo: poner } = await req.json();
  if (typeof poner !== "boolean") throw new Aviso("No sé hacer eso.");
  await ejemplo(poner);
});
