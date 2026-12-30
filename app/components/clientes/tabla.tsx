"use client";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { abierta, descuido, ordenar, ultimoContacto, type Orden } from "@/lib/clientes";
import { useDireccion } from "@/lib/direccion";
import { diaCorto } from "@/lib/frases";
import type { Cliente, Org } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { Etapa, type mover } from "./etapa";
import { Inicial } from "./inicial";

const COLUMNAS: { id?: Orden; texto: string; ancho?: string }[] = [
  { id: "empresa", texto: "Cliente", ancho: "w-[24%]" }, { id: "etapa", texto: "En qué va", ancho: "w-44" }, { texto: "Próximo paso" }, { id: "fecha", texto: "Para cuándo", ancho: "w-32" }, { id: "contacto", texto: "Último contacto", ancho: "w-36 max-lg:hidden" }, { id: "prioridad", texto: "Prioridad", ancho: "w-24 max-lg:hidden" },
];
const PRIORIDAD: Record<string, string> = { alta: "Alta", media: "Media", baja: "Baja" };

/** Todos los clientes, uno por fila. En el celular, la misma información apilada. */
export function Tabla({ org: o, pasa, abrir, alMover }: { org: Org; pasa: (a: Cliente) => boolean; abrir: (a: Cliente) => void; alMover: typeof mover }) {
  const [p, poner] = useDireccion();
  const orden = { por: COLUMNAS.find((c) => c.id && c.id === p.get("orden"))?.id ?? "fecha", alReves: p.get("al") === "reves" };
  const ordena = (id: Orden) => poner({ orden: id === "fecha" ? undefined : id, al: id === orden.por && !orden.alReves ? "reves" : undefined });
  const filas = ordenar(o, orden.por, orden.alReves).filter(pasa);
  const cuando = (a: Cliente) => {
    const mal = descuido(a, o.actividad, o.hoy);
    return <span title={mal} className={cn((mal || (a.fecha_proximo && a.fecha_proximo <= o.hoy && abierta(a))) && "font-medium text-brand-text")}>{a.fecha_proximo ? diaCorto(a.fecha_proximo) : mal ?? ""}</span>;
  };
  return (
    <>
      <div className="mt-4 hidden md:block">
        <Table className="table-fixed text-base">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {COLUMNAS.map(({ id, texto, ancho }) => (
                <TableHead key={texto} aria-sort={id === orden.por ? (orden.alReves ? "descending" : "ascending") : undefined} className={cn("font-normal text-muted-foreground", ancho)}>
                  {id ? <button type="button" onClick={() => ordena(id)} className={cn("toque relative inline-flex items-center gap-1 outline-none hover:text-foreground focus-visible:underline", id === orden.por && "font-medium text-foreground")}>{texto}{id === orden.por && (orden.alReves ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />)}</button> : texto}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((a) => (
              <TableRow key={a.id} onClick={() => abrir(a)} className={cn("relative cursor-pointer", !abierta(a) && "opacity-55")}>
                <TableCell className="py-3">
                  <button type="button" onClick={(e) => { e.stopPropagation(); abrir(a); }} className="toda-la-fila flex w-full items-center gap-3 text-left"><Inicial nombre={a.empresa} tam={36} /><span className="min-w-0"><span className="block truncate font-semibold">{a.empresa}</span>{a.contacto && <span className="block truncate text-sm text-muted-foreground">{a.contacto}</span>}</span></button>
                </TableCell>
                <TableCell><Etapa suelta cliente={a} etapas={o.etapas} alMover={alMover} /></TableCell>
                <TableCell className="whitespace-normal"><span className="line-clamp-2">{a.proximo_paso || <span className="text-muted-foreground">{a.etapa === "perdido" && a.motivo_perdida ? a.motivo_perdida : "Falta decidirlo"}</span>}</span></TableCell>
                <TableCell>{cuando(a)}</TableCell>
                <TableCell className="text-muted-foreground max-lg:hidden">{diaCorto(ultimoContacto(a, o.actividad)) || "Ninguno"}</TableCell>
                <TableCell className={cn("max-lg:hidden", a.prioridad === "alta" ? "font-medium" : "text-muted-foreground")}>{PRIORIDAD[a.prioridad]}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="mt-3 md:hidden">
        {filas.map((a) => (
          <li key={a.id} className={cn("relative border-b py-4 last:border-0", !abierta(a) && "opacity-55")}>
            <button type="button" onClick={() => abrir(a)} className="toda-la-fila flex w-full items-start gap-3 text-left"><Inicial nombre={a.empresa} tam={40} /><span className="min-w-0 flex-1"><span className="flex items-baseline gap-3"><span className="flex-1 truncate font-semibold">{a.empresa}</span><span className="shrink-0 text-sm">{cuando(a)}</span></span><span className="line-clamp-2 text-muted-foreground">{a.proximo_paso || "Falta decidir el próximo paso"}</span></span></button>
            <div className="mt-1 pl-[52px]"><Etapa suelta cliente={a} etapas={o.etapas} alMover={alMover} /></div>
          </li>
        ))}
      </ul>
    </>
  );
}
