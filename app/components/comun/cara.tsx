import Image from "next/image";
import { persona } from "@/lib/agentes";
import type { Persona } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** La cara de un agente, o la tuya. Con `anillo` se ve como una historia; con `gira`, está trabajando. */
export function Cara({ id, tam = 40, anillo, gira, className }: { id: Persona; tam?: number; anillo?: boolean; gira?: boolean; className?: string }) {
  const a = persona(id);
  const borde = tam > 60 ? 3 : 2;
  const cara = (
    <span className="relative block size-full overflow-hidden rounded-full" style={{ background: `color-mix(in oklab, ${a.color} 16%, var(--background))` }}>
      {id === "direccion" ? <span className="grid size-full place-items-center font-semibold" style={{ fontSize: tam * 0.34 }}>Tú</span> : <Image src={`/agentes/${a.id}.webp`} alt="" fill sizes={`${tam}px`} unoptimized className="object-cover" />}
    </span>
  );
  if (!anillo && !gira) return <span className={cn("block shrink-0", className)} style={{ width: tam, height: tam }}>{cara}</span>;
  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-full", className)} style={{ width: tam, height: tam, padding: borde }}>
      <span className={cn("absolute inset-0 rounded-full", gira ? "anillo" : "bg-border")} data-gira={gira || undefined} />
      <span className="relative block size-full rounded-full bg-background" style={{ padding: borde }}>{cara}</span>
    </span>
  );
}
