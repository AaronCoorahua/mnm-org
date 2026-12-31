import type { Metadata } from "next";
import { Suspense } from "react";
import { Today, TodayLoading } from "@/components/today/today";
import { tr } from "@/lib/i18n";

export const generateMetadata = (): Metadata => ({ title: tr("nav.today") });
export default function Page() {
  return <Suspense fallback={<TodayLoading />}><Today /></Suspense>;
}
