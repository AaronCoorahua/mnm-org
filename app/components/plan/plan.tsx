"use client";
import { ChevronDown, Plus } from "lucide-react";
import { toast } from "sonner";
import { Cara } from "@/components/comun/cara";
import { Barra, Cargando } from "@/components/comun/esqueleto";
import { Panel } from "@/components/comun/panel";
import { Pestanas } from "@/components/comun/pestanas";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PERSONAS, persona } from "@/lib/agentes";
import { empezarTareas, useOrg } from "@/lib/api";
import { useDireccion } from "@/lib/direccion";
import { Calendario } from "./calendario";
import { Contenido } from "./contenido";
import { FichaTarea } from "./ficha";
import { Ritmo, RitmoCargando } from "./ritmo";
import { Tablero } from "./tablero";

/** Pone a trabajar. Que empezaron ya se ve en su fila o en su columna: solo se avisa si alguna no pudo. */
export async function empezar(ids: string[]) {
  try {
    const r = await empezarTareas(ids);
    if (r.aviso) toast(r.empezaron.length === 1 ? "Empezó una tarea" : `Empezaron ${r.empezaron.length} tareas`, { description: r.aviso });
  } catch (e) { toast.error((e as Error).message); }
}

const marco = "flex min-h-[calc(100dvh-6rem)] flex-col px-4 pt-6 md:min-h-[calc(100dvh-2.5rem)] lg:px-8 lg:pt-9";
export const PlanCargando = () => (
  <div className={marco}>
    <Cargando>
      <span className="flex h-8 items-center"><Barra className="h-5 w-full max-w-md" /></span>
      <span className="mt-1 flex h-[45px] max-w-[70ch] flex-col justify-center gap-2.5"><Barra className="h-3" /><Barra className="h-3 w-1/3" /></span>
      <RitmoCargando className="mt-6 max-w-3xl" />
      <span className="mt-5 flex h-[45px] items-center gap-6 border-b"><Barra className="w-14" /><Barra className="w-20" /><Barra className="w-20" /></span>
      <span className="flex gap-3 overflow-hidden py-5">{[4, 1, 3, 3].map((n, i) => <span key={i} className="w-[82vw] shrink-0 space-y-2 rounded-3xl bg-muted/50 p-2 sm:w-72 lg:w-auto lg:flex-1"><span className="flex h-11 items-center px-3"><Barra className="w-24" /></span>{Array.from({ length: n }, (_, j) => <span key={j} className="block h-[114px] rounded-2xl border bg-background" />)}</span>)}</span>
    </Cargando>
  </div>
);

export function Plan() {
  const { data, error } = useOrg();
  const [p, poner] = useDireccion();
  const ver = p.get("ver"), vista = ver === "calendario" || ver === "contenido" ? ver : "tablero";
  const abierta = p.get("tarea");
  const quien = PERSONAS.find((x) => x === p.get("quien"));
  if (!data) return error ? <p role="alert" className="py-24 text-center text-muted-foreground">{error.message}</p> : <PlanCargando />;
  const tareas = data.tareas.filter((t) => !quien || t.para === quien);
  const elegida = data.tareas.find((t) => t.id === abierta);
  const [meta, ...resto] = data.meta.split(". ");

  return (
    <div className={marco}>
      <h1 className="text-2xl font-semibold tracking-tight text-balance">{meta.replace(/\.$/, "") || "Plan"}</h1>
      {resto.length > 0 && <p className="mt-1 max-w-[70ch] text-muted-foreground">{resto.join(". ")}</p>}
      <Ritmo datos={data.ritmo} className="mt-6 max-w-3xl" />
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 sm:border-b">
        <Pestanas id="plan" valor={vista} alCambiar={(v) => poner({ ver: v === "tablero" ? undefined : v, pieza: undefined })} opciones={[{ id: "tablero", texto: "Tablero" }, { id: "calendario", texto: "Calendario" }, { id: "contenido", texto: "Contenido" }]} className="flex-1 max-sm:basis-full max-sm:border-b" />
        {vista !== "contenido" && <div className="flex flex-1 items-center justify-between gap-2 sm:flex-none sm:pb-2">
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={`De quién: ${quien ? persona(quien).nombre : "todos"}. Cambiar`} className="toque relative flex h-9 items-center gap-1.5 rounded-full px-3 max-sm:-ml-3 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">{quien ? <><Cara id={quien} tam={20} />{persona(quien).nombre}</> : "Todos"}<ChevronDown className="size-4 text-muted-foreground" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-xl">
              <DropdownMenuItem onClick={() => poner({ quien: undefined })}>Todos</DropdownMenuItem>
              {PERSONAS.map((x) => <DropdownMenuItem key={x} onClick={() => poner({ quien: x })}><Cara id={x} tam={22} />{persona(x).nombre}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" className="h-9 rounded-full px-4" aria-label="Agregar una tarea" onClick={() => poner({ tarea: "nueva" })}><Plus />Tarea</Button>
        </div>}
      </div>
      {vista === "contenido" ? <Contenido org={data} abierta={p.get("pieza") ?? undefined} abrir={(id) => poner({ pieza: id })} /> : vista === "tablero" ? <Tablero tareas={tareas} todas={data.tareas} hoy={data.hoy} abrir={(id) => poner({ tarea: id })} /> : <Calendario tareas={tareas} todas={data.tareas} hoy={data.hoy} abrir={(id) => poner({ tarea: id })} />}
      <Panel abierto={Boolean(elegida) || abierta === "nueva"} alCerrar={() => poner({ tarea: undefined })} clave={abierta ?? undefined}>
        {(elegida || abierta === "nueva") && <FichaTarea key={abierta} tarea={elegida} todas={data.tareas} hoy={data.hoy} alSalir={() => poner({ tarea: undefined })} />}
      </Panel>
    </div>
  );
}
