import type { Metadata } from "next";
import { Suspense } from "react";
import { Feed, FeedLoading } from "@/components/job/feed";
import { tr } from "@/lib/i18n";

export const generateMetadata = (): Metadata => ({ title: tr("nav.history") });
export default function Page() {
  return (
    <div className="mx-auto max-w-[660px] px-4 pt-6 lg:pt-9">
      <h1 className="mb-3 text-2xl font-semibold tracking-tight">{tr("nav.history")}</h1>
      <Suspense fallback={<FeedLoading />}><Feed /></Suspense>
    </div>
  );
}
