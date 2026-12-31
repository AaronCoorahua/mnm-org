import { createReadStream, readFileSync, statSync } from "node:fs";
import { Readable } from "node:stream";
import { LISTS } from "@/lib/lists";
import { py } from "@/lib/server/py";
import { shorten } from "@/lib/server/log";
import { ORG, visibleFile } from "@/lib/server/paths";
import { tr } from "@/lib/i18n";

export const dynamic = "force-dynamic";
/** A work file: text as it is, or an image or video that can be skipped through. */
export async function GET(req: Request) {
  const filePath = new URL(req.url).searchParams.get("path") ?? "";
  if (Object.hasOwn(LISTS, filePath)) return new Response(await py("csv", LISTS[filePath].table), { headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });
  const v = visibleFile(filePath);
  if (!v) return new Response(tr("errors.noFile"), { status: 404 });
  const sure = { "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" };
  if (v.type === "text") return new Response(shorten(readFileSync(v.full, "utf8"), ORG), { headers: { ...sure, "Content-Type": "text/plain; charset=utf-8" } });
  const total = statSync(v.full).size;
  const r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") ?? "");
  const from = r ? Number(r[1]) : 0, a = r?.[2] ? Math.min(Number(r[2]), total - 1) : total - 1;
  if (from > a) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  return new Response(Readable.toWeb(createReadStream(v.full, { start: from, end: a })) as ReadableStream, {
    status: r ? 206 : 200, headers: { ...sure, "Content-Type": v.type, "Accept-Ranges": "bytes", "Content-Length": String(a - from + 1), ...(r && { "Content-Range": `bytes ${from}-${a}/${total}` }) },
  });
}
