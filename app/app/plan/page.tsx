import type { Metadata } from "next";
import { Suspense } from "react";
import { Plan, PlanCargando } from "@/components/plan/plan";

export const metadata: Metadata = { title: "Plan" };
export default function Pagina() {
  return <Suspense fallback={<PlanCargando />}><Plan /></Suspense>;
}
