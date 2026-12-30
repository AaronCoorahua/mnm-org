import { NextResponse, type NextRequest } from "next/server";
import { permitida } from "@/lib/puerta";

/** Esta app lanza agentes en tu equipo: solo le responde a sí misma, nunca a otra página abierta en el navegador. */
export function proxy(req: NextRequest) {
  const h = (n: string) => req.headers.get(n);
  return permitida(req.method, h("host"), h("origin"), h("sec-fetch-site")) ? NextResponse.next() : new NextResponse("No permitido", { status: 403 });
}
