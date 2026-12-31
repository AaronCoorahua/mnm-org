"use client";
import { Clapperboard, FileText, Mail, Table2 } from "lucide-react";
import { useOrg } from "@/lib/api";
import { fileName } from "@/lib/phrases";
import { useViewer } from "./viewer";
import { tr } from "@/lib/i18n";

function Icon({ filePath }: { filePath: string }) {
  const I = filePath.startsWith("drafts/") ? Mail : /\.csv$/.test(filePath) ? Table2 : /\.mp4$/.test(filePath) ? Clapperboard : FileText;
  return <I className="size-4 shrink-0 text-muted-foreground" />;
}

/** What an agent left done, one tap away. */
export function FileCards({ pathList: quoted, max = 4 }: { pathList: string[]; max?: number }) {
  const { open, locate } = useViewer();
  const pathList = [...new Set(quoted.flatMap((r) => locate(r) ?? []))];
  const { data } = useOrg();
  const images = pathList.filter((r) => /\.(png|jpg|webp)$/.test(r));
  const order = pathList.filter((r) => /\.(md|csv|txt|mp4)$/.test(r)).sort((a, b) => Number(b.startsWith("drafts/")) - Number(a.startsWith("drafts/")) || Number(b.endsWith("/plan.md")) - Number(a.endsWith("/plan.md")));
  if (!order.length && !images.length) return null;
  const title = (r: string) => (r.startsWith("drafts/") && [...(data?.drafts ?? []), ...(data?.sent ?? [])].find((b) => r.endsWith(b.file))?.header.subject) || data?.customers.find((a) => a.profile === r)?.company || fileName(r);
  return (
    <div className="flex flex-wrap gap-2">
      {images.length > 0 && (
        <div className="no-scrollbar flex w-full gap-2 overflow-x-auto pb-1">
          {images.map((r, i) => (
            <button key={r} type="button" aria-label={tr("files.image", { n: i + 1 })} onClick={(e) => { e.stopPropagation(); open(r); }} className="h-44 shrink-0 overflow-hidden rounded-xl border outline-none transition-transform duration-200 ease-smooth hover:scale-[1.02] focus-visible:ring-2 focus-visible:ring-ring">
              {/* eslint-disable-next-line @next/next/no-img-element -- it comes from disk, there is nothing to optimize */}
              <img src={`/api/files?path=${encodeURIComponent(r)}`} alt="" loading="lazy" className="h-full w-auto" />
            </button>
          ))}
        </div>
      )}
      {order.slice(0, max).map((r) => (
        <button key={r} type="button" onClick={(e) => { e.stopPropagation(); open(r); }}
          className="touch-target relative flex max-w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-medium outline-none transition-[background-color,transform] duration-200 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]">
          <Icon filePath={r} /><span className="truncate">{title(r)}</span>
        </button>
      ))}
      {order.length > max && <span className="self-center text-sm text-muted-foreground">{tr("common.more", { n: order.length - max })}</span>}
    </div>
  );
}
