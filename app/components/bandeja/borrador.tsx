"use client";
import { Check, Copy, TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BotonAgente } from "@/components/comun/boton-agente";
import { Texto } from "@/components/comun/texto";
import { Cuadro } from "@/components/comun/cuadro";
import { avisarQueEmpezo } from "@/components/trabajo/pedir";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { cambiarBorrador, escribirTarea, lanzar, useOrg } from "@/lib/api";
import { salePieza } from "@/lib/contenido";
import { conEnlaces, sinEnlaces, trozos } from "@/lib/enlaces";
import { quienSigue } from "@/lib/frases";
import type { PorRevisar } from "@/lib/hoy";
import type { Borrador as Tipo } from "@/lib/tipos";
import { dato, deQuien, direccion, paraQuien, tipoBorrador } from "./tipos";

const campo = "w-full resize-none rounded-2xl border bg-transparent px-4 py-3 outline-none focus:border-foreground/30";

/** Copia dos versiones: en un correo se pega con enlaces y en un chat, como texto. */
const copiarTexto = (t: string) => navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([conEnlaces(t)], { type: "text/html" }), "text/plain": new Blob([sinEnlaces(t)], { type: "text/plain" }) })]);

/** Un dato del correo con su botón para copiarlo. */
function Renglon({ titulo, copia, children }: { titulo: string; copia: string; children: React.ReactNode }) {
  const [hecho, setHecho] = useState(false);
  const copiar = () => navigator.clipboard.writeText(copia).then(() => { setHecho(true); setTimeout(() => setHecho(false), 1800); }, () => toast.error("No pude copiarlo. Selecciónalo y cópialo a mano."));
  return (
    <div className="flex min-h-12 items-center gap-3 py-1">
      <dt className="w-14 shrink-0 text-muted-foreground">{titulo}</dt>
      <dd className="min-w-0 flex-1 break-words">{children}</dd>
      {copia && <button type="button" aria-label={hecho ? "Copiado" : `Copiar ${titulo.toLowerCase()}`} title={hecho ? "Copiado" : "Copiar"} onClick={() => void copiar()} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{hecho ? <Check className="size-4 text-bien" /> : <Copy className="size-4" />}</button>}
    </div>
  );
}

/** Un texto listo para salir. El agente lo escribe; la persona lo copia, lo manda y lo marca. */
export function Borrador({ borrador: b, enviado, de, alSalir }: { borrador: Tipo; enviado: boolean; /** La tarea que lo encargó, si la hubo. */ de?: PorRevisar; alSalir: () => void }) {
  const [modo, setModo] = useState<"ver" | "editar" | "cambios" | "firma">("ver");
  const router = useRouter();
  const [asunto, setAsunto] = useState(b.datos.asunto ?? "");
  const [cuerpo, setCuerpo] = useState(b.cuerpo);
  const [nota, setNota] = useState("");
  const [firma, setFirma] = useState({ nombre: "", telefono: "", linkedin: "" });
  const [copiado, setCopiado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [oyendo, setOyendo] = useState(false);
  const sinFirma = b.avisos?.some((a) => a.startsWith("Falta tu firma"));
  const conAvisos = Boolean(b.avisos?.length) && !enviado;
  const post = b.datos.tipo === "publicacion";
  const { data } = useOrg();
  const cliente = data?.embudo.find((a) => a.empresa.toLowerCase() === b.datos.empresa?.trim().toLowerCase());
  const destino = direccion(b.datos.para) || direccion(cliente?.medio);
  const sale = data && salePieza(b, data.contenido, data.hoy);
  const video = /^videos\/[\w/-]+\.mp4$/.test(b.datos.adjunto ?? "") ? `/api/archivos?ruta=${encodeURIComponent(b.datos.adjunto)}` : undefined;
  const para = post ? paraQuien(b) : dato(b.datos.empresa) || dato(b.datos.para);

  async function hacer(fn: () => Promise<unknown>) {
    setOcupado(true);
    try { await fn(); } catch (e) { toast.error((e as Error).message); } finally { setOcupado(false); }
  }
  const mover = (accion: "enviado" | "descartar") => hacer(async () => {
    await cambiarBorrador({ accion, archivo: b.archivo });
    // Enviarlo es dar por buena la tarea, si no dejó nada más.
    const cierra = accion === "enviado" && de?.tarea && de.trabajo!.archivos.filter((a) => a.startsWith("bandeja/")).length === 1 ? de.tarea.id : undefined;
    const marcar = (estado: "hecho" | "por_revisar") => (cierra ? escribirTarea({ accion: "cambia", id: cierra, datos: { estado } }) : undefined);
    const r = await marcar("hecho");
    toast(accion === "descartar" ? "Descartado" : post ? "Marcado como publicado" : "Marcado como enviado", { description: quienSigue(r?.sigue), action: { label: "Deshacer", onClick: () => void cambiarBorrador({ accion: "restaurar", archivo: b.archivo }).then(() => marcar("por_revisar")).catch((e: Error) => toast.error(e.message)) } });
    alSalir();
  });
  const pedirCambios = () => hacer(async () => {
    const id = await lanzar({ agente: deQuien(b), seguir: de?.trabajo?.id, texto: `Cambia el borrador bandeja/${b.archivo}: ${nota.trim()}\n\nEdita ese mismo archivo, no crees otro, y pásalo por el control.` });
    alSalir();
    avisarQueEmpezo(deQuien(b), () => router.push(`/t/${id}`));
  });

  return (
    <motion.article initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex min-h-full flex-col">
      <SheetTitle className="mb-5 pr-10 font-normal text-muted-foreground">{tipoBorrador(b)}{enviado ? " que ya enviaste" : para && ` para ${para}`}{sale && !enviado && <span className="block font-medium text-foreground">{sale}</span>}</SheetTitle>
      <div className="flex-1">
        {modo === "editar" ? (
          <div className="space-y-3">
            {!post && <input value={asunto} onChange={(e) => setAsunto(e.target.value)} aria-label="Asunto" className={campo} />}
            <textarea autoFocus value={cuerpo} onChange={(e) => setCuerpo(e.target.value)} aria-label="Texto" className={`${campo} field-sizing-content min-h-72`} />
          </div>
        ) : post ? (
          <div className="rounded-2xl border p-5">
            <div className="mb-4 flex items-center gap-3"><span className="grid size-11 place-items-center rounded-full bg-muted"><span className="font-semibold">{data?.empresa.charAt(0)}</span></span><p className="leading-tight"><span className="font-semibold">{data?.empresa}</span><span className="block text-sm text-muted-foreground">Así se verá en {para || "tu perfil"}</span></p></div>
            <p className="break-words whitespace-pre-wrap">{b.cuerpo}</p>
            {video && <div className="mt-4 space-y-2"><video src={video} controls preload="metadata" className="max-h-[60dvh] rounded-xl" /><a href={video} download={b.datos.adjunto.split("/").pop()} className="inline-block text-sm font-medium underline underline-offset-4">Descargar el video</a></div>}
          </div>
        ) : (
          <>
            <dl className="mb-6 divide-y border-y">
              {b.datos.tipo !== "soporte" && <Renglon titulo="Para" copia={destino}>{destino || <span className="text-muted-foreground">Falta su correo. {cliente ? <Link href={`/clientes?a=${encodeURIComponent(cliente.empresa)}`} className="text-foreground underline underline-offset-4">Agrégalo en {cliente.empresa}</Link> : "Pregúntaselo o búscalo en su web."}</span>}</Renglon>}
              {b.datos.asunto && <Renglon titulo="Asunto" copia={b.datos.asunto}><span className="font-semibold">{b.datos.asunto}</span></Renglon>}
            </dl>
            <p className="text-base break-words whitespace-pre-wrap">{trozos(b.cuerpo).map((x, i) => (x.url ? <a key={i} href={x.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{x.texto}</a> : x.texto))}</p>
          </>
        )}
        {modo !== "editar" && conAvisos && (
          <div className="mt-6 flex gap-3 rounded-2xl bg-aviso-suave px-4 py-3 text-aviso"><TriangleAlert className="mt-0.5 size-[18px] shrink-0" /><div className="space-y-1">{b.avisos!.map((a) => <p key={a}>{a.replace(/ \(empresa\/remitente\.json.*\)/, "")}</p>)}</div></div>
        )}
        {modo === "ver" && dato(b.datos.fuentes) && (
          <details className="mt-6 text-sm text-muted-foreground"><summary className="toque relative w-fit cursor-pointer rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">De dónde lo sacó</summary><Texto className="mt-2">{b.datos.fuentes}</Texto></details>
        )}
        {modo === "firma" && (
          <div className="mt-6 space-y-3">
            {([["nombre", "Tu nombre o el de tu empresa", "organization"], ["telefono", "Teléfono", "tel"], ["linkedin", "Enlace de tu LinkedIn", "url"]] as const).map(([k, texto, auto], i) => (
              <input key={k} autoFocus={i === 0} type={k === "linkedin" ? "url" : k === "telefono" ? "tel" : "text"} autoComplete={auto} placeholder={texto} aria-label={texto} value={firma[k]} onChange={(e) => setFirma({ ...firma, [k]: e.target.value })} className={campo} />
            ))}
            <p className="text-sm text-muted-foreground">Se guarda en tu equipo y se usará en los próximos correos.</p>
          </div>
        )}
        {modo === "cambios" && <Cuadro className="mt-6" enfocar nombre="Qué cambiarías" pista="Más corto, y quita la parte de la multa" valor={nota} poner={setNota} desactivado={ocupado} alCambiarVoz={setOyendo} />}
      </div>
      {!enviado && (
        <div className="sticky -bottom-6 mt-6 flex flex-wrap items-center gap-2 border-t bg-popover py-4 sm:-bottom-8">
          {modo === "ver" ? (
            <>
              {conAvisos && !copiado && (sinFirma ? <Button size="lg" onClick={() => setModo("firma")} className="rounded-full px-5">Poner mi firma</Button> : <BotonAgente quien={deQuien(b)} onClick={() => { setNota(`Corrige esto: ${b.avisos!.join(" ")}`); setModo("cambios"); }}>Que lo corrija</BotonAgente>)}
              <Button size="lg" variant={conAvisos || copiado ? "outline" : "default"} onClick={() => void copiarTexto(b.cuerpo).then(() => setCopiado(true), () => toast.error("No pude copiarlo. Selecciónalo y cópialo a mano."))} className="min-w-[9.25rem] rounded-full px-5">{copiado ? <><Check />Copiado</> : <><Copy />Copiar texto</>}</Button>
              <span role="status" className="sr-only">{copiado && "Copiado"}</span>
              <Button size="lg" variant={copiado ? "default" : "outline"} disabled={ocupado} onClick={() => void mover("enviado")} className="rounded-full px-5"><Check />{post ? "Ya lo publiqué" : "Ya lo envié"}</Button>
              <Button size="lg" variant="ghost" onClick={() => setModo("editar")} className="rounded-full">Editar</Button>
              {!(conAvisos && !sinFirma) && <BotonAgente variant="ghost" quien={deQuien(b)} onClick={() => setModo("cambios")}>Pedir cambios</BotonAgente>}
              <Button size="lg" variant="ghost" disabled={ocupado} onClick={() => void mover("descartar")} className="ml-auto rounded-full text-muted-foreground">Descartar</Button>
            </>
          ) : (
            <>
              {modo === "cambios" ? <BotonAgente quien={deQuien(b)} disabled={ocupado || oyendo || !nota.trim()} onClick={() => void pedirCambios()}>Pedírselo</BotonAgente> : <Button size="lg" disabled={ocupado || !(modo === "firma" ? firma.nombre && firma.telefono && firma.linkedin : cuerpo.trim())} className="rounded-full px-5"
                onClick={() => void (modo === "firma" ? hacer(async () => { await cambiarBorrador({ accion: "firmar", archivo: b.archivo, firma }); setModo("ver"); }) : hacer(async () => { await cambiarBorrador({ accion: "guardar", archivo: b.archivo, cuerpo, asunto: post ? undefined : asunto }); setCopiado(false); setModo("ver"); }))}>Guardar</Button>}
              <Button size="lg" variant="ghost" onClick={() => { setModo("ver"); setCuerpo(b.cuerpo); setAsunto(b.datos.asunto ?? ""); }} className="rounded-full">Cancelar</Button>
            </>
          )}
        </div>
      )}
    </motion.article>
  );
}
