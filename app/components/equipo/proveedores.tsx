"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Barra, Cargando } from "@/components/comun/esqueleto";
import { Button } from "@/components/ui/button";
import { agente } from "@/lib/agentes";
import { cambiarMotor, useMotores } from "@/lib/api";
import { motor } from "@/lib/motores";
import type { MotorVista } from "@/lib/tipos";

/** El modelo es opcional: vacío, usa el que ya tenga puesto ese programa. */
function ModeloPropio({ m }: { m: MotorVista }) {
  const [texto, setTexto] = useState(m.modelo);
  const [falla, setFalla] = useState("");
  const [guardando, setGuardando] = useState(false);
  const campo = `modelo-${m.id}`;
  const guardar = () => { setGuardando(true); setFalla(""); cambiarMotor({ motor: m.id, modelo: texto }).catch((e: Error) => setFalla(e.message)).finally(() => setGuardando(false)); };
  return (
    <form className="mt-4" onSubmit={(e) => { e.preventDefault(); guardar(); }}>
      <label htmlFor={campo} className="mb-1.5 block text-sm font-medium">Modelo</label>
      <div className="flex gap-2">
        <input id={campo} value={texto} onChange={(e) => { setTexto(e.target.value); setFalla(""); }} placeholder={`El que tengas puesto, o ${motor(m.id).ejemplo}`} autoComplete="off" spellCheck={false} aria-invalid={Boolean(falla)} aria-describedby={`${campo}-falla`} className="h-11 min-w-0 flex-1 rounded-xl border bg-transparent px-3 outline-none focus:border-foreground/30 aria-invalid:border-brand-text" />
        <Button type="submit" variant="outline" disabled={guardando || texto.trim() === m.modelo} className="rounded-full px-5">Guardar</Button>
      </div>
      <p id={`${campo}-falla`} role="alert" className="mt-1.5 min-h-5 text-sm text-brand-text">{falla}</p>
    </form>
  );
}

function Fila({ m, ocupado, usar }: { m: MotorVista; ocupado: boolean; usar: () => void }) {
  const d = motor(m.id), nombres = m.agentes.map((a) => agente(a).nombre);
  const aparte = !m.general && nombres.length > 0;
  return (
    <li className="border-b py-5 last:border-0">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{d.nombre}</h3>
          <p className="text-muted-foreground">{d.cuenta}</p>
          {aparte && <p className="mt-1 text-sm">Lo {nombres.length === 1 ? "usa" : "usan"} {new Intl.ListFormat("es").format(nombres)}</p>}
        </div>
        {m.general ? <span className="flex h-9 shrink-0 items-center text-sm font-medium">El de tu equipo</span>
          : m.instalado && !m.motivo && <Button size="lg" variant="outline" disabled={ocupado} aria-label={`Usar ${d.nombre} con todo el equipo`} className="rounded-full px-4" onClick={usar}>Usar</Button>}
      </div>
      {m.instalado && m.motivo && <p className="mt-2 text-sm text-brand-text">{m.motivo}</p>}
      {m.instalado && !m.motivo && d.ojo && <p className="mt-2 text-sm text-muted-foreground">{d.ojo}</p>}
      {m.instalado && !m.motivo && m.id !== "claude" && m.agentes.length > 0 && <ModeloPropio key={m.modelo} m={m} />}
      {!m.instalado && (
        <details className="mt-2">
          <summary className="toque relative w-fit cursor-pointer rounded-sm text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">Cómo instalarlo</summary>
          <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm marker:text-muted-foreground">
            <li>En una terminal, instálalo:<code className="mt-1.5 block rounded-xl bg-muted px-3 py-2.5 break-all select-all">{d.instalar}</code></li>
            <li>Entra con tu cuenta:<code className="mt-1.5 block rounded-xl bg-muted px-3 py-2.5 break-all select-all">{d.entrar}</code></li>
            <li>Vuelve a esta página. <a href={d.web} target="_blank" rel="noreferrer" className="rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">Página de {d.nombre}</a></li>
          </ol>
        </details>
      )}
    </li>
  );
}

/** Con qué programa trabaja el equipo y de qué cuenta sale. */
export function Proveedores() {
  const { data, error } = useMotores();
  const [ocupado, setOcupado] = useState(false);
  if (!data) return error ? <p role="alert" className="py-20 text-center text-muted-foreground">{error.message}</p> : <Cargando className="mx-auto max-w-[660px] pt-7"><Barra className="w-56" />{[0, 1, 2, 3].map((i) => <span key={i} className="flex h-[89px] flex-col justify-center gap-3 border-b last:border-0"><Barra className="w-32" /><Barra className="w-52" /></span>)}</Cargando>;
  const usar = (m: MotorVista) => { setOcupado(true); cambiarMotor({ motor: m.id }).catch((e: Error) => void toast.error(e.message)).finally(() => setOcupado(false)); };
  return (
    <div className="mx-auto max-w-[660px] pt-7">
      <h2 className="text-lg font-semibold tracking-tight">Con qué trabaja tu equipo</h2>
      <p className="mt-1 text-muted-foreground">Vale desde el próximo trabajo. En el perfil de cada agente puedes ponerle otro solo a él.</p>
      <ul className="mt-2">{data.map((m) => <Fila key={m.id} m={m} ocupado={ocupado} usar={() => usar(m)} />)}</ul>
    </div>
  );
}
