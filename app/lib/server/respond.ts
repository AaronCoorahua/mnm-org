import "server-only";
import { NextResponse } from "next/server";
import { Notice } from "./py";
import { tr } from "../i18n";

/** Runs something and answers with JSON. A Notice is for the person; anything else is logged and told without details. */
export async function respond(fn: () => unknown) {
  try {
    return NextResponse.json((await fn()) ?? { ok: true });
  } catch (e) {
    if (e instanceof Notice) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: tr("errors.myFault") }, { status: 500 });
  }
}
