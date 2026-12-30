"use client";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { usePedir } from "@/components/trabajo/pedir";
import { separar, type Comando } from "@/lib/agentes";
import { nombreArchivo, pedidoHumano } from "@/lib/frases";
import { cn } from "@/lib/utils";
import { Cara } from "./cara";
import { useVisor } from "./visor";

const ARCHIVO = /^(?!.*(AAAA|tema|su-area))(empresa|ventas|growth|finanzas|producto|operaciones|bandeja|semanas|videos)\/[^\s`]+\.(md|csv|txt|json|png|jpg|webp|mp4)$/;

function EnlaceArchivo({ ruta, children }: { ruta: string; children: React.ReactNode }) {
  const { abrir, hallar } = useVisor();
  if (!hallar(ruta)) return <span>{children}</span>;
  return <button type="button" onClick={(e) => { e.stopPropagation(); abrir(ruta); }} className="cursor-pointer text-left font-medium break-words text-brand-text underline-offset-4 hover:underline">{children}</button>;
}

/** Un comando que recomienda un agente se puede usar con un clic. */
function Recomendado({ comando: c, resto, children }: { comando: Comando; resto: string; children: string }) {
  const pedir = usePedir();
  return <button type="button" onClick={(e) => { e.stopPropagation(); pedir({ comando: c.id, texto: resto }); }} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-muted py-0.5 pr-2.5 pl-1 align-middle font-medium transition-colors hover:bg-foreground hover:text-background"><Cara id={c.agente} tam={20} /><span className="truncate">{children}</span></button>;
}

const PIEZAS: Components = {
  a: ({ href = "", children }) => (ARCHIVO.test(href) ? <EnlaceArchivo ruta={href}>{children}</EnlaceArchivo>
    : <a href={href} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="font-medium break-words text-brand-text underline-offset-4 hover:underline">{children}</a>),
  code: ({ children, className }) => {
    const t = String(children);
    if (!className && ARCHIVO.test(t)) return <EnlaceArchivo ruta={t}>{nombreArchivo(t)}</EnlaceArchivo>;
    const { comando, resto } = separar(t);
    if (!className && comando && !comando.deHoy) return <Recomendado comando={comando} resto={resto}>{pedidoHumano(t)}</Recomendado>;
    return <code className={cn("rounded-md bg-muted px-1.5 py-0.5 text-sm break-words", className)}>{children}</code>;
  },
  // Lo que escribe un agente puede traer una imagen de fuera: se muestra su texto, no se descarga.
  img: ({ alt }) => <span className="text-muted-foreground">{alt}</span>,
  table: ({ children }) => <div className="my-3 overflow-x-auto"><table className="w-full text-sm">{children}</table></div>,
};

/** El texto de un agente, con letra cómoda y los archivos convertidos en enlaces. */
export function Texto({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("min-w-0 break-words [&_blockquote]:my-3 [&_blockquote]:rounded-xl [&_blockquote]:bg-muted [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote>*:first-child]:mt-0 [&_blockquote>*:last-child]:mb-0 [&_h1]:mt-6 [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1 [&_h3]:font-semibold [&_hr]:my-5 [&_li]:my-1 [&_li]:pl-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2.5 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-muted [&_pre]:p-4 [&_pre]:text-sm [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_strong]:font-semibold [&_td]:border-b [&_td]:py-2 [&_td]:pr-4 [&_td]:align-top [&_th]:border-b [&_th]:py-2 [&_th]:pr-4 [&_th]:text-left [&_th]:font-medium [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0", className)}>
      <Markdown remarkPlugins={[remarkGfm]} components={PIEZAS}>{children}</Markdown>
    </div>
  );
}
