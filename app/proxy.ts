import { NextResponse, type NextRequest } from "next/server";
import { isAllowed } from "@/lib/gate";
import { tr } from "@/lib/i18n";

/** This app launches agents on your computer: it only answers to itself, never to another page open in the browser. */
export function proxy(req: NextRequest) {
  const h = (n: string) => req.headers.get(n);
  return isAllowed(req.method, h("host"), h("origin"), h("sec-fetch-site")) ? NextResponse.next() : new NextResponse(tr("errors.notAllowed"), { status: 403 });
}
