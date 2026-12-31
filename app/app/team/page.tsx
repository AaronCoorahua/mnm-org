import type { Metadata } from "next";
import { Suspense } from "react";
import { Team, TeamLoading } from "@/components/team/team";
import { tr } from "@/lib/i18n";

export const generateMetadata = (): Metadata => ({ title: tr("nav.team") });
export default function Page() {
  return <Suspense fallback={<TeamLoading />}><Team /></Suspense>;
}
