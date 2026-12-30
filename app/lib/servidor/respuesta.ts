import "server-only";
import { NextResponse } from "next/server";
import { Aviso } from "./py";

/** Corre algo y contesta JSON. Un Aviso es para la persona; cualquier otra cosa se registra y se cuenta sin detalles. */
export async function responder(fn: () => unknown) {
  try {
    return NextResponse.json((await fn()) ?? { ok: true });
  } catch (e) {
    if (e instanceof Aviso) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Algo falló de mi lado. Inténtalo otra vez." }, { status: 500 });
  }
}
