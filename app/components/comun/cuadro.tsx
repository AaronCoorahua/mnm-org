"use client";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Voz } from "./voz";

type Props = { valor: string; poner: (texto: string) => void; /** Se ve encima. Sin ella, `nombre` lo dice a quien no ve la pantalla. */ etiqueta?: string; nombre?: string; pista?: string; enfocar?: boolean; desactivado?: boolean; /** true mientras graba o pasa la voz a texto. */ alCambiarVoz?: (ocupado: boolean) => void; /** Con Enter; Mayús y Enter baja de renglón. */ alEnviar?: () => void; /** Sin borde: ya está dentro de otra caja. */ suelto?: boolean; className?: string };

/** Donde se escribe o se habla. Empieza en una fila, crece con el texto y, desde unas ocho, se desplaza por dentro. */
export function Cuadro({ valor, poner, etiqueta, nombre, pista, enfocar, desactivado, alCambiarVoz, alEnviar, suelto, className }: Props) {
  const id = useId();
  const [oyendo, setOyendo] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  // Al hablar, lo último queda siempre a la vista; al terminar, el cursor va al final para seguir escribiendo.
  useEffect(() => { const a = area.current; if (oyendo && a) a.scrollTop = a.scrollHeight; }, [valor, oyendo]);
  const cambiaVoz = (o: boolean) => { setOyendo(o); alCambiarVoz?.(o); if (!o) requestAnimationFrame(() => { const a = area.current; if (a) { a.focus(); a.setSelectionRange(a.value.length, a.value.length); a.scrollTop = a.scrollHeight; } }); };
  return (
    <div className={className}>
      {etiqueta && <label htmlFor={id} className="mb-1.5 block text-muted-foreground">{etiqueta}</label>}
      <div className={cn("flex items-end gap-1", !suelto && "rounded-3xl border py-1 pr-1 pl-4 transition-colors focus-within:border-foreground/30")}>
        <textarea ref={area} id={id} value={valor} rows={1} autoFocus={enfocar} readOnly={desactivado || oyendo} aria-label={etiqueta ? undefined : nombre} placeholder={oyendo ? "Te escucho" : pista}
          onChange={(e) => poner(e.target.value)}
          onKeyDown={(e) => { if (alEnviar && !oyendo && e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); alEnviar(); } }}
          className={cn("field-sizing-content max-h-52 min-w-0 flex-1 resize-none bg-transparent py-2 leading-6 outline-none transition-colors placeholder:text-muted-foreground", oyendo && "text-foreground/65")} />
        <Voz valor={valor} poner={poner} desactivado={desactivado} alCambiar={cambiaVoz} />
      </div>
    </div>
  );
}
