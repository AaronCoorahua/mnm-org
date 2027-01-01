import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Team, TeamLoading } from "@/components/team/team";
import { tr } from "@/lib/i18n";

export const generateMetadata = (): Metadata => ({ title: tr("nav.team") });
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if ((await searchParams).view === "history") redirect("/history"); // It was a tab here until 0.3.1.
  return <Suspense fallback={<TeamLoading />}><Team /></Suspense>;
}
