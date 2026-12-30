"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Apagada, useEditor, useTrabajos } from "@/lib/api";
import { porReiniciar } from "@/lib/editor";

/** Si la app se apaga, se dice una vez y se quita solo al volver. */
export function Conexion() {
  const { error } = useTrabajos();
  const { data } = useEditor();
  const abierta = useRef("");
  const version = data?.version;
  // La app se volvió a preparar: esta página es de la versión anterior. Si hay algo a medio escribir, no se pierde.
  useEffect(() => {
    if (!version) return;
    if (!abierta.current) abierta.current = version;
    if (abierta.current === version) return;
    abierta.current = version;
    if ([...document.querySelectorAll("textarea")].some((x) => x.value.trim())) toast("La app cambió", { duration: Infinity, action: { label: "Actualizar", onClick: () => location.reload() } });
    else location.reload();
  }, [version]);
  return (
    <AnimatePresence>
      {error instanceof Apagada && <motion.p role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="fixed bottom-20 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-foreground px-5 py-2.5 text-center text-sm text-background md:bottom-6">{porReiniciar(data?.cambio) ? "Poniendo el cambio del Editor. Vuelve sola en un minuto." : "La app está apagada. Ábrela otra vez y esto se conecta solo."}</motion.p>}
    </AnimatePresence>
  );
}
