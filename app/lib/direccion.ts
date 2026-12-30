import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

/** Lo que se eligió en una pantalla vive en su dirección: al recargar o volver atrás sigue ahí. Un valor vacío se quita. */
export function useDireccion() {
  const p = useSearchParams(), ruta = usePathname();
  const poner = (cambio: Record<string, string | undefined>) => {
    const q = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(cambio)) { if (v) q.set(k, v); else q.delete(k); }
    window.history.replaceState(null, "", `${ruta}${q.size ? `?${q}` : ""}`);
  };
  return [p, poner] as const;
}

/** Un texto que se busca: se ve al instante mientras se escribe y queda en la dirección. */
export function useBusqueda(clave = "q") {
  const [p, poner] = useDireccion();
  const enDireccion = p.get(clave) ?? "";
  const [q, setQ] = useState(enDireccion);
  const [antes, setAntes] = useState(enDireccion);
  // La dirección quedó sin búsqueda desde fuera, por ejemplo al tocar otra vez la sección en el menú.
  if (enDireccion !== antes) { setAntes(enDireccion); if (!enDireccion) setQ(""); }
  return [q, (v: string) => { setQ(v); poner({ [clave]: v }); }] as const;
}
