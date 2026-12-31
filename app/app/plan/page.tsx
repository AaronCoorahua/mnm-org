import type { Metadata } from "next";
import { Suspense } from "react";
import { Plan, PlanLoading } from "@/components/plan/plan";
import { tr } from "@/lib/i18n";

export const generateMetadata = (): Metadata => ({ title: tr("nav.plan") });
export default function Page() {
  return <Suspense fallback={<PlanLoading />}><Plan /></Suspense>;
}
