import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Perfil, PerfilCargando } from "@/components/agente/perfil";
import { AGENTES } from "@/lib/agentes";

type P = { params: Promise<{ id: string }> };
const buscar = async ({ params }: P) => { const { id } = await params; return AGENTES.find((a) => a.id === id); };

export const generateMetadata = async (p: P): Promise<Metadata> => ({ title: (await buscar(p))?.nombre });
export default async function Pagina(p: P) {
  const a = await buscar(p);
  if (!a) notFound();
  return <Suspense fallback={<PerfilCargando />}><Perfil key={a.id} id={a.id} /></Suspense>;
}
