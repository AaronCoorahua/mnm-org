"use client";
import { MotionConfig } from "motion/react";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { SWRConfig } from "swr";
import { Paneles } from "@/components/comun/panel";
import { Visor } from "@/components/comun/visor";
import { Pedir } from "@/components/trabajo/pedir";
import { Conexion } from "./conexion";

// SWR espera cada vez más entre intentos; aquí la app vive en este equipo y vuelve en segundos.
const CONEXION = { onErrorRetry: (_e: Error, _k: string, _c: unknown, otra: (o: { retryCount: number }) => unknown, o: { retryCount: number }) => void setTimeout(() => otra(o), 2500) };

function Avisos() {
  const { resolvedTheme } = useTheme();
  return <Toaster position="top-center" theme={resolvedTheme === "dark" ? "dark" : "light"} toastOptions={{ className: "font-sans! rounded-2xl!", classNames: { actionButton: "h-8! rounded-full! px-3! text-sm!" } }} />;
}

export function Proveedores({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
        <SWRConfig value={CONEXION}>
          <Paneles><Pedir><Visor>{children}</Visor></Pedir></Paneles>
          <Conexion />
        </SWRConfig>
        <Avisos />
      </MotionConfig>
    </ThemeProvider>
  );
}
