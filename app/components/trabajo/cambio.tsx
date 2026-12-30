"use client";
import { useState } from "react";
import { toast } from "sonner";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Cara } from "@/components/comun/cara";
import { TextoCargando } from "@/components/comun/esqueleto";
import { Button } from "@/components/ui/button";
import { decidirCambio, lanzar, pedir, useEditor } from "@/lib/api";
import type { Fase } from "@/lib/editor";
import { cn } from "@/lib/utils";

const DICE: Record<Exclude<Fase, "trabajando">, string> = {
  probando: "Ya escribió el cambio. Lo estoy probando antes de ponerlo.",
  por_aprobar: "El cambio pasó las pruebas y espera tu visto bueno.",
  en_espera: "El cambio pasó las pruebas. Se pone solo cuando nadie esté trabajando.",
  aplicando: "Poniendo el cambio. La app se apaga y vuelve sola en un minuto.",
  fallo: "El cambio no se puso.",
  aplicado: "El cambio ya está puesto.",
};

/** Se abre en su sitio: la misma tarjeta también sale dentro de un panel. */
function Lineas() {
  const [abierto, setAbierto] = useState(false);
  const [lineas, setLineas] = useState<string[]>();
  const abrir = () => { setAbierto(!abierto); if (!abierto && !lineas) void pedir<{ lineas: string }>("/api/editor?lineas").then((r) => setLineas(r.lineas.split("\n").filter((l) => !/^(index |--- |\+\+\+ |new file|deleted file|\\ No)/.test(l))), (e: Error) => toast.error(e.message)); };
  return (
    <>
      <Button size="lg" variant="ghost" className="rounded-full" aria-expanded={abierto} onClick={abrir}>{abierto ? "Ocultar las líneas" : "Ver las líneas"}</Button>
      {abierto && (
        <div className="order-last mt-3 basis-full">
          <p className="mb-2 text-sm text-muted-foreground">En verde, lo que entra. En rojo, lo que sale.</p>
          <div className="max-h-[60dvh] overflow-auto rounded-xl border p-3 font-mono text-xs leading-relaxed">
            {!lineas && <TextoCargando />}
            {lineas?.map((l, i) => { const archivo = /^diff --git .* "?b\/copia\/(.+?)"?$/.exec(l)?.[1] ?? /^diff --git "?a\/antes\/(.+?)"? /.exec(l)?.[1]; return archivo ? <p key={i} className="mt-5 mb-1 font-sans text-sm font-semibold first:mt-0">{archivo}</p> : <pre key={i} className={cn("w-max min-w-full px-2", l.startsWith("+") && "bg-bien/15", l.startsWith("-") && "bg-brand-text/15", l.startsWith("@@") && "my-1 text-muted-foreground")}>{l.startsWith("@@") ? "" : l || " "}</pre>; })}
          </div>
        </div>
      )}
    </>
  );
}

/** En qué va lo que el Editor cambió de esta app y lo que puedes hacer con eso. `de`: solo si el cambio es de esa conversación. */
export function CambioEditor({ de, className }: { de?: string; className?: string }) {
  const { data } = useEditor();
  const [ocupado, setOcupado] = useState(false);
  const c = data?.cambio;
  if (!c || c.fase === "trabajando" || (de ? c.trabajo !== de : c.fase === "aplicado" && !c.error)) return null;
  const hacer = (p: Promise<unknown>) => { setOcupado(true); p.catch((e: Error) => toast.error(e.message)).finally(() => setOcupado(false)); };
  const boton = (accion: "aplicar" | "descartar" | "deshacer", texto: string) => <Button size="lg" variant={accion === "aplicar" ? "default" : "ghost"} disabled={ocupado} className="rounded-full px-5" onClick={() => hacer(decidirCambio(accion))}>{texto}</Button>;
  const [error, ...detalle] = (c.error ?? "").split("\n");
  const vivo = c.fase === "probando" || c.fase === "aplicando";
  return (
    <section aria-label="El cambio del Editor" className={cn("rounded-3xl border p-5", className)}>
      <div className="flex items-start gap-4">
        <Cara id="editor" tam={44} gira={vivo} />
        <div className="min-w-0 flex-1" role="status">
          <p className="font-medium">{c.deshacer ? (c.fase === "aplicando" ? "Quitando el cambio. La app vuelve sola en un minuto." : "El cambio se quita cuando nadie esté trabajando.") : DICE[c.fase]}</p>
          {error && <p className="mt-1 text-brand-text">{error}</p>}
          {c.fase === "por_aprobar" && <p className="mt-1 text-muted-foreground">Toca {new Intl.ListFormat("es").format(data.toca)}. Por eso te pregunto antes.</p>}
          {detalle.length > 0 && <details className="mt-2 text-sm text-muted-foreground"><summary className="cursor-pointer outline-none hover:text-foreground focus-visible:underline">Ver qué falló</summary><pre className="mt-2 max-h-60 overflow-auto rounded-xl bg-muted p-3 text-xs whitespace-pre-wrap">{detalle.join("\n").trim()}</pre></details>}
        </div>
      </div>
      {!vivo && (c.archivos.length > 0 || c.fase === "fallo") && (
        <div className="mt-4 flex flex-wrap items-center gap-1">
          {c.fase === "por_aprobar" && boton("aplicar", "Poner el cambio")}
          {c.fase === "fallo" && <BotonAgente quien="editor" disabled={ocupado} onClick={() => hacer(lanzar({ texto: `Tu cambio no se puso. Corrígelo.\n\n${c.error ?? ""}`, seguir: c.trabajo }))}>Que lo corrija</BotonAgente>}
          {c.archivos.length > 0 && <Lineas />}
          {c.fase === "aplicado" ? boton("deshacer", "Deshacer") : boton("descartar", c.deshacer ? "Mejor no" : "Descartar")}
        </div>
      )}
    </section>
  );
}
