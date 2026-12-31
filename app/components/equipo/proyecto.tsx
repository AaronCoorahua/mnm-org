"use client";
import { useState } from "react";
import { Barra, Cargando } from "@/components/comun/esqueleto";
import { Button } from "@/components/ui/button";
import { cambiarProyectos, useProyectos } from "@/lib/api";

/** Una carpeta con lo único que se puede hacer con ella. */
function Fila({ nombre, detalle, falla, accion, ocupado, alTocar }: { nombre: string; detalle: string; falla?: string; accion: "Enlazar" | "Quitar"; ocupado: boolean; alTocar: () => void }) {
  return (
    <li className="flex items-center gap-4 border-b py-3.5 last:border-0">
      <div className="min-w-0 flex-1"><p className="font-semibold break-words">{nombre}</p><p className="text-sm break-all text-muted-foreground">{detalle}</p>{falla && <p className="mt-1 text-sm text-brand-text">{falla}</p>}</div>
      <Button size="lg" variant={accion === "Quitar" ? "ghost" : "outline"} disabled={ocupado} aria-label={`${accion} ${nombre}`} className="rounded-full px-4" onClick={alTocar}>{accion}</Button>
    </li>
  );
}

/** Dónde está lo que vende la empresa, para que los agentes lo lean. */
export function Proyecto() {
  const { data: p, error } = useProyectos();
  const [ruta, setRuta] = useState("");
  const [falla, setFalla] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [otra, setOtra] = useState(false);
  if (!p) return error ? <p role="alert" className="py-20 text-center text-muted-foreground">{error.message}</p> : <Cargando className="mx-auto max-w-[660px] space-y-4 pt-8"><Barra className="w-32" /><Barra className="w-4/5" /><span className="block h-[68px] rounded-2xl bg-muted" /></Cargando>;

  const cambiar = (accion: "enlazar" | "quitar", cual: string) => {
    setOcupado(true); setFalla("");
    cambiarProyectos(accion, cual).then(() => { setRuta(""); setOtra(false); }, (e: Error) => setFalla(e.message)).finally(() => setOcupado(false));
  };
  const hay = p.enlazados.length > 0;
  return (
    <div className="mx-auto max-w-[660px] pt-7">
      <h2 className="text-lg font-semibold tracking-tight">Tu proyecto</h2>
      <p className="mt-1 text-muted-foreground">Los agentes lo leen para saber qué hace y cómo se usa. No pueden cambiarlo.</p>
      {hay && <ul className="mt-4 border-y">{p.enlazados.map((x) => <Fila key={x.ruta} nombre={x.nombre} detalle={x.ruta} falla={x.motivo && `${x.motivo} Quítala y enlázala otra vez.`} accion="Quitar" ocupado={ocupado} alTocar={() => cambiar("quitar", x.ruta)} />)}</ul>}
      {hay && !otra ? <Button size="lg" variant="outline" className="mt-5 rounded-full px-5" onClick={() => setOtra(true)}>Enlazar otra carpeta</Button> : (
        <>
          <form className="mt-7" onSubmit={(e) => { e.preventDefault(); cambiar("enlazar", ruta); }}>
            <label htmlFor="carpeta" className="mb-1.5 block font-medium">Carpeta</label>
            <div className="flex gap-2">
              <input id="carpeta" autoFocus={otra} value={ruta} onChange={(e) => { setRuta(e.target.value); setFalla(""); }} placeholder="../mi-app" autoComplete="off" spellCheck={false} aria-invalid={Boolean(falla)} aria-describedby="carpeta-falla" className="h-11 min-w-0 flex-1 rounded-xl border bg-transparent px-3 outline-none focus:border-foreground/30 aria-invalid:border-brand-text" />
              <Button type="submit" disabled={ocupado || !ruta.trim()} className="rounded-full px-5">Enlazar</Button>
            </div>
            <p id="carpeta-falla" role="alert" className="mt-1.5 min-h-5 text-sm text-brand-text">{falla}</p>
          </form>
          {p.cerca.length > 0 && <section className="mt-5"><h3 className="font-medium">Al lado de MNM Org</h3><ul className="mt-1">{p.cerca.slice(0, 6).map((x) => <Fila key={x.ruta} nombre={x.nombre} detalle={x.ruta} accion="Enlazar" ocupado={ocupado} alTocar={() => cambiar("enlazar", x.ruta)} />)}</ul></section>}
        </>
      )}
    </div>
  );
}
