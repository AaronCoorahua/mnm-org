"use client";
import { Clapperboard, FileText, Mail, Table2 } from "lucide-react";
import { useOrg } from "@/lib/api";
import { nombreArchivo } from "@/lib/frases";
import { useVisor } from "./visor";

function Icono({ ruta }: { ruta: string }) {
  const I = ruta.startsWith("bandeja/") ? Mail : /\.csv$/.test(ruta) ? Table2 : /\.mp4$/.test(ruta) ? Clapperboard : FileText;
  return <I className="size-4 shrink-0 text-muted-foreground" />;
}

/** Lo que dejó hecho un agente, a un toque. */
export function FichasArchivo({ rutas: citadas, max = 4 }: { rutas: string[]; max?: number }) {
  const { abrir, hallar } = useVisor();
  const rutas = [...new Set(citadas.flatMap((r) => hallar(r) ?? []))];
  const { data } = useOrg();
  const imagenes = rutas.filter((r) => /\.(png|jpg|webp)$/.test(r));
  const orden = rutas.filter((r) => /\.(md|csv|txt|mp4)$/.test(r)).sort((a, b) => Number(b.startsWith("bandeja/")) - Number(a.startsWith("bandeja/")) || Number(b.endsWith("/plan.md")) - Number(a.endsWith("/plan.md")));
  if (!orden.length && !imagenes.length) return null;
  const titulo = (r: string) => (r.startsWith("bandeja/") && [...(data?.bandeja ?? []), ...(data?.enviados ?? [])].find((b) => r.endsWith(b.archivo))?.datos.asunto) || data?.embudo.find((a) => a.ficha === r)?.empresa || nombreArchivo(r);
  return (
    <div className="flex flex-wrap gap-2">
      {imagenes.length > 0 && (
        <div className="sin-barra flex w-full gap-2 overflow-x-auto pb-1">
          {imagenes.map((r, i) => (
            <button key={r} type="button" aria-label={`Ver la imagen ${i + 1}`} onClick={(e) => { e.stopPropagation(); abrir(r); }} className="h-44 shrink-0 overflow-hidden rounded-xl border outline-none transition-transform duration-200 ease-suave hover:scale-[1.02] focus-visible:ring-2 focus-visible:ring-ring">
              {/* eslint-disable-next-line @next/next/no-img-element -- sale del disco, no hay nada que optimizar */}
              <img src={`/api/archivos?ruta=${encodeURIComponent(r)}`} alt="" loading="lazy" className="h-full w-auto" />
            </button>
          ))}
        </div>
      )}
      {orden.slice(0, max).map((r) => (
        <button key={r} type="button" onClick={(e) => { e.stopPropagation(); abrir(r); }}
          className="toque relative flex max-w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-medium outline-none transition-[background-color,transform] duration-200 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]">
          <Icono ruta={r} /><span className="truncate">{titulo(r)}</span>
        </button>
      ))}
      {orden.length > max && <span className="self-center text-sm text-muted-foreground">y {orden.length - max} más</span>}
    </div>
  );
}
