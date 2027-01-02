import type { Metadata } from "next";
import { tr } from "@/lib/i18n";

export const generateMetadata = (): Metadata => ({ title: tr("nav.history") });
export default function Page() {
  return <p className="grid min-h-[70dvh] place-items-center px-8 text-center text-muted-foreground">{tr("history.pick")}</p>;
}
