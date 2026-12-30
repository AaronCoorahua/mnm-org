import type { Metadata } from "next";
import { Suspense } from "react";
import { Hoy, HoyCargando } from "@/components/hoy/hoy";

export const metadata: Metadata = { title: "Hoy" };
export default function Pagina() {
  return <Suspense fallback={<HoyCargando />}><Hoy /></Suspense>;
}
