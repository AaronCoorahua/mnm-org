import { createReadStream, readFileSync, statSync } from "node:fs";
import { Readable } from "node:stream";
import { LISTAS } from "@/lib/listas";
import { py } from "@/lib/servidor/py";
import { acortar } from "@/lib/servidor/registro";
import { ORG, archivoVisible } from "@/lib/servidor/rutas";

export const dynamic = "force-dynamic";
/** Un archivo de trabajo: texto tal cual, o imagen y video con permiso para adelantar. */
export async function GET(req: Request) {
  const ruta = new URL(req.url).searchParams.get("ruta") ?? "";
  if (Object.hasOwn(LISTAS, ruta)) return new Response(await py("csv", LISTAS[ruta].tabla), { headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });
  const v = archivoVisible(ruta);
  if (!v) return new Response("No encuentro ese archivo.", { status: 404 });
  const seguro = { "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" };
  if (v.tipo === "texto") return new Response(acortar(readFileSync(v.completa, "utf8"), ORG), { headers: { ...seguro, "Content-Type": "text/plain; charset=utf-8" } });
  const total = statSync(v.completa).size;
  const r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") ?? "");
  const de = r ? Number(r[1]) : 0, a = r?.[2] ? Math.min(Number(r[2]), total - 1) : total - 1;
  if (de > a) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  return new Response(Readable.toWeb(createReadStream(v.completa, { start: de, end: a })) as ReadableStream, {
    status: r ? 206 : 200, headers: { ...seguro, "Content-Type": v.tipo, "Accept-Ranges": "bytes", "Content-Length": String(a - de + 1), ...(r && { "Content-Range": `bytes ${de}-${a}/${total}` }) },
  });
}
