import type { Metadata } from "next";
import { Suspense } from "react";
import { Clientes, ClientesCargando } from "@/components/clientes/clientes";

export const metadata: Metadata = { title: "Clientes" };
export default function Pagina() {
  return <Suspense fallback={<ClientesCargando />}><Clientes /></Suspense>;
}
