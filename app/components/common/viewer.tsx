"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useState } from "react";
import useSWR from "swr";
import { SheetTitle } from "@/components/ui/sheet";
import { AppOff, readFile, useOrg } from "@/lib/api";
import { field, csvRows, fileName, valueText } from "@/lib/phrases";
import { locate } from "@/lib/lists";
import { TextLoading } from "./skeleton";
import { Panel, usePanel } from "./panel";
import { RichText } from "./rich-text";
import { tr } from "@/lib/i18n";

/** `open` shows a file; `locate` tells where it is now, or nothing if it no longer exists: what cannot be opened is not offered. */
const Context = createContext<{ open: (filePath: string) => void; locate: (filePath: string) => string | undefined }>({ open: () => {}, locate: () => undefined });
export const useViewer = () => useContext(Context);

const url = (filePath: string) => `/api/files?path=${encodeURIComponent(filePath)}`;

function TableView({ text }: { text: string }) {
  const [titles = [], ...rows] = csvRows(text);
  const hidden = ["id", "job", "created"];
  if (!rows.length) return <p className="text-muted-foreground">{tr("viewer.nothing")}</p>;
  return (
    <div className="divide-y">
      {rows.map((f, i) => (
        <dl key={i} className="grid gap-x-4 gap-y-1 py-4 first:pt-0 sm:grid-cols-[9rem_1fr]">
          {f.map((v, j) => v.trim() && !hidden.includes(titles[j]) && <div key={j} className="contents"><dt className="text-muted-foreground">{field(titles[j] ?? "")}</dt><dd className="mb-2 break-words sm:mb-0">{valueText(titles[j], v)}</dd></div>)}
        </dl>
      ))}
    </div>
  );
}

function Content({ filePath }: { filePath: string }) {
  const media = /\.(png|jpg|webp)$/i.test(filePath) ? "image" : /\.mp4$/i.test(filePath) ? "video" : null;
  const { data, error } = useSWR(media ? null : url(filePath), readFile, { shouldRetryOnError: (e) => e instanceof AppOff });
  // eslint-disable-next-line @next/next/no-img-element -- it comes from disk, there is nothing to optimize
  if (media === "image") return <img src={url(filePath)} alt={fileName(filePath)} className="mx-auto max-h-[80dvh] rounded-xl" />;
  if (media === "video") return <video src={url(filePath)} controls className="mx-auto max-h-[80dvh] rounded-xl" />;
  if (error) return <p className="text-muted-foreground">{error.message}</p>;
  if (data === undefined) return <TextLoading />;
  if (filePath.endsWith(".csv")) return <TableView text={data} />;
  if (filePath.endsWith(".md")) return <RichText>{data.replace(/^---\n[\s\S]*?\n---\n/, "") || tr("viewer.empty")}</RichText>;
  return <pre className="text-sm whitespace-pre-wrap">{data}</pre>;
}

/** A side panel that opens any company file without leaving where you are. From another panel, it takes its place. */
export function Viewer({ children }: { children: React.ReactNode }) {
  const [filePath, setFilePath] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const panel = usePanel();
  const { data } = useOrg();
  const where = (r: string) => locate(r, data?.files);
  const open = (requested: string) => {
    const r = where(requested) ?? requested, file = r.split("/").pop()!;
    if (r.startsWith("drafts/") && data?.drafts.some((b) => b.file === file)) { setIsOpen(false); return router.push(`/?draft=${encodeURIComponent(file)}`); }
    if (panel.put(<><h2 className="mb-5 text-lg font-semibold">{fileName(r)}</h2><Content filePath={r} /></>)) return;
    setFilePath(r);
    setIsOpen(true);
  };
  return (
    <Context.Provider value={{ open, locate: where }}>
      {children}
      <Panel isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <SheetTitle className="mb-5 pr-10 text-lg font-semibold">{fileName(filePath)}</SheetTitle>
        {filePath && <Content filePath={filePath} />}
      </Panel>
    </Context.Provider>
  );
}
