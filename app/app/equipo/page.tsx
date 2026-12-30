import type { Metadata } from "next";
import { Suspense } from "react";
import { Equipo, EquipoCargando } from "@/components/equipo/equipo";

export const metadata: Metadata = { title: "Equipo" };
export default function Pagina() {
  return <Suspense fallback={<EquipoCargando />}><Equipo /></Suspense>;
}
