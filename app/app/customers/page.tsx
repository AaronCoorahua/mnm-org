import type { Metadata } from "next";
import { Suspense } from "react";
import { Customers, CustomersLoading } from "@/components/customers/customers";
import { tr } from "@/lib/i18n";

export const generateMetadata = (): Metadata => ({ title: tr("nav.customers") });
export default function Page() {
  return <Suspense fallback={<CustomersLoading />}><Customers /></Suspense>;
}
