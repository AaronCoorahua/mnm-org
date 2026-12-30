import { Conversacion } from "@/components/trabajo/conversacion";

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  return <Conversacion id={(await params).id} />;
}
