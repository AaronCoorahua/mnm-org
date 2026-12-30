"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useState } from "react";
import useSWR from "swr";
import { SheetTitle } from "@/components/ui/sheet";
import { Apagada, leerArchivo, useOrg } from "@/lib/api";
import { campo, etapa, filasCsv, nombreArchivo } from "@/lib/frases";
import { hallar } from "@/lib/listas";
import { TextoCargando } from "./esqueleto";
import { Panel, usePanel } from "./panel";
import { Texto } from "./texto";

/** `abrir` muestra un archivo; `hallar` dice dónde está ahora, o nada si ya no existe: lo que no se puede abrir no se ofrece. */
const Contexto = createContext<{ abrir: (ruta: string) => void; hallar: (ruta: string) => string | undefined }>({ abrir: () => {}, hallar: () => undefined });
export const useVisor = () => useContext(Contexto);

const url = (ruta: string) => `/api/archivos?ruta=${encodeURIComponent(ruta)}`;

function Tabla({ texto }: { texto: string }) {
  const [titulos = [], ...filas] = filasCsv(texto);
  const oculto = ["id", "trabajo", "creada", "creado"];
  if (!filas.length) return <p className="text-muted-foreground">Todavía no hay nada anotado.</p>;
  return (
    <div className="divide-y">
      {filas.map((f, i) => (
        <dl key={i} className="grid gap-x-4 gap-y-1 py-4 first:pt-0 sm:grid-cols-[9rem_1fr]">
          {f.map((v, j) => v.trim() && !oculto.includes(titulos[j]) && <div key={j} className="contents"><dt className="text-muted-foreground">{campo(titulos[j] ?? "")}</dt><dd className="mb-2 break-words sm:mb-0">{titulos[j] === "etapa" || titulos[j] === "estado" ? etapa(v) : v}</dd></div>)}
        </dl>
      ))}
    </div>
  );
}

function Contenido({ ruta }: { ruta: string }) {
  const medio = /\.(png|jpg|webp)$/i.test(ruta) ? "imagen" : /\.mp4$/i.test(ruta) ? "video" : null;
  const { data, error } = useSWR(medio ? null : url(ruta), leerArchivo, { shouldRetryOnError: (e) => e instanceof Apagada });
  // eslint-disable-next-line @next/next/no-img-element -- sale del disco, no hay nada que optimizar
  if (medio === "imagen") return <img src={url(ruta)} alt={nombreArchivo(ruta)} className="mx-auto max-h-[80dvh] rounded-xl" />;
  if (medio === "video") return <video src={url(ruta)} controls className="mx-auto max-h-[80dvh] rounded-xl" />;
  if (error) return <p className="text-muted-foreground">{error.message}</p>;
  if (data === undefined) return <TextoCargando />;
  if (ruta.endsWith(".csv")) return <Tabla texto={data} />;
  if (ruta.endsWith(".md")) return <Texto>{data.replace(/^---\n[\s\S]*?\n---\n/, "") || "Está vacío."}</Texto>;
  return <pre className="text-sm whitespace-pre-wrap">{data}</pre>;
}

/** Un panel lateral donde se abre cualquier archivo de la organización sin salir de donde estás. Desde otro panel, ocupa su lugar. */
export function Visor({ children }: { children: React.ReactNode }) {
  const [ruta, setRuta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const router = useRouter();
  const panel = usePanel();
  const { data } = useOrg();
  const donde = (r: string) => hallar(r, data?.archivos);
  const abrir = (pedida: string) => {
    const r = donde(pedida) ?? pedida, archivo = r.split("/").pop()!;
    if (r.startsWith("bandeja/") && data?.bandeja.some((b) => b.archivo === archivo)) { setAbierto(false); return router.push(`/?b=${encodeURIComponent(archivo)}`); }
    if (panel.poner(<><h2 className="mb-5 text-lg font-semibold">{nombreArchivo(r)}</h2><Contenido ruta={r} /></>)) return;
    setRuta(r);
    setAbierto(true);
  };
  return (
    <Contexto.Provider value={{ abrir, hallar: donde }}>
      {children}
      <Panel abierto={abierto} alCerrar={() => setAbierto(false)}>
        <SheetTitle className="mb-5 pr-10 text-lg font-semibold">{nombreArchivo(ruta)}</SheetTitle>
        {ruta && <Contenido ruta={ruta} />}
      </Panel>
    </Contexto.Provider>
  );
}
