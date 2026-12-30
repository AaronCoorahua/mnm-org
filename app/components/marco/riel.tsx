"use client";
import { Building2, House, Plus, SquareKanban, UsersRound, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { usePedir } from "@/components/trabajo/pedir";
import { agente } from "@/lib/agentes";
import { refrescar, useOrg, useTrabajos } from "@/lib/api";
import { miDia, rutina } from "@/lib/hoy";
import { cn } from "@/lib/utils";
import { Tema } from "./tema";
import { UsoDelPlan } from "./uso";

/** Avisa cuando un agente termina, estés en la pantalla que estés. */
function useAlTerminar() {
  const { data } = useTrabajos();
  const router = useRouter();
  const aqui = usePathname();
  const enMarcha = useRef(new Set<string>());
  useEffect(() => {
    if (!data) return;
    for (const t of data) {
      if (t.estado === "marcha" || !enMarcha.current.has(t.id)) continue;
      void refrescar("/api/org", "/api/agentes", "/api/equipo", "/api/uso");
      if (t.estado === "detenido" || aqui === `/t/${t.id}` || (rutina(t) && aqui === "/")) continue;
      const nombre = agente(t.agente).nombre;
      const opciones = { action: { label: "Ver", onClick: () => router.push(rutina(t) ? "/" : `/?r=${t.id}`) } };
      // ui: ok 31, pasa en otra pantalla y lleva a verlo
      if (t.estado === "listo") toast.success(`${nombre} terminó`, opciones);
      else toast.error(`${nombre} no pudo terminar`, opciones);
    }
    enMarcha.current = new Set(data.filter((t) => t.estado === "marcha").map((t) => t.id));
  }, [data, aqui, router]);
}

function Enlace({ a, icono: Icono, cuenta, children, className }: { a: string; icono: LucideIcon; cuenta?: number; children: string; className?: string }) {
  const ruta = usePathname();
  const activo = a === "/" ? ruta === "/" || ruta.startsWith("/t/") : ruta.startsWith(a) || (a === "/equipo" && ruta.startsWith("/agente/"));
  return (
    <Link href={a} aria-current={activo ? "page" : undefined} aria-label={cuenta ? `${children}, ${cuenta} pendientes` : children}
      className={cn("group relative flex h-12 items-center justify-center gap-4 rounded-xl px-3 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring max-md:flex-1 xl:justify-start", className)}>
      <span className="relative transition-transform duration-200 ease-suave group-hover:scale-105 group-active:scale-95">
        <Icono className="size-6" strokeWidth={activo ? 2.4 : 1.75} />
        {cuenta ? (
          <motion.span key={cuenta} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="absolute -top-1.5 -right-2 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-background bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground">{cuenta}</motion.span>
        ) : null}
      </span>
      <span className={cn("hidden text-base xl:inline", activo && "font-semibold")}>{children}</span>
    </Link>
  );
}

export function Riel() {
  const { data } = useOrg();
  const { data: trabajos } = useTrabajos();
  const pedir = usePedir();
  const enHoy = usePathname() === "/";
  useAlTerminar();
  const d = data && miDia(data, trabajos);
  return (
    <nav aria-label="Principal" className="fixed z-40 flex bg-background max-md:inset-x-0 max-md:bottom-0 max-md:border-t max-md:px-2 max-md:py-1 md:inset-y-0 md:left-0 md:w-[76px] md:flex-col md:gap-1 md:border-r md:px-3 md:py-6 xl:w-[236px]">
      <Link href="/" aria-label="Ir al inicio" className="mb-7 flex items-center justify-center gap-3 px-3 max-md:hidden xl:justify-start">
        <Image src="/icon.svg" alt="" width={32} height={32} priority unoptimized />
        <span className="hidden text-lg font-semibold tracking-tight xl:inline">MNM Org</span>
      </Link>
      <Enlace a="/" icono={House} cuenta={d && d.revisar.length + d.ahora.length}>Hoy</Enlace>
      <Enlace a="/plan" icono={SquareKanban}>Plan</Enlace>
      <Enlace a="/clientes" icono={Building2} className="max-md:order-2">Clientes</Enlace>
      <Enlace a="/equipo" icono={UsersRound} className="max-md:order-2">Equipo</Enlace>
      <button type="button" aria-label="Pedir algo" onClick={() => pedir()} className={cn("flex h-12 items-center justify-center gap-3 rounded-full bg-primary font-semibold text-primary-foreground outline-none transition-[background-color,transform] hover:bg-brand-hover focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 max-md:order-1 max-md:mx-2 max-md:w-12 md:mt-5", enHoy && "md:hidden")}><Plus className="size-5" strokeWidth={2.4} /><span className="hidden xl:inline">Pedir algo</span></button>
      <UsoDelPlan />
      <Tema className="flex h-12 items-center justify-center gap-4 rounded-xl px-3 text-base outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring max-md:hidden xl:justify-start"><span className="hidden xl:inline">Cambiar tema</span></Tema>
    </nav>
  );
}
