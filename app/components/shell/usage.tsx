"use client";
import Link from "next/link";
import { useOrg, useUsage } from "@/lib/api";
import { isEngine } from "@/lib/engines";
import { together, percentText } from "@/lib/usage";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

export function Meter({ pct, className }: { pct: number; className?: string }) {
  return <span aria-hidden className={cn("block h-1.5 overflow-hidden rounded-full bg-border", className)}>{pct > 0 && <span className="block h-full min-w-1 rounded-full bg-foreground transition-[width] duration-500 ease-smooth" style={{ width: `${Math.min(100, pct)}%` }} />}</span>;
}

/** How much of the Claude plan the agents have used, always in view. Tapping it shows how much each one used. */
export function PlanUsage() {
  const org = useOrg().data, measured = useUsage().data?.usage;
  const usage = org && Object.values(org.models).every(isEngine) ? null : measured; // If nobody works with Claude, there is no plan to measure.
  const rows = usage ? [{ length: tr("usage.fiveHours"), compact: tr("usage.fiveShort"), pct: together(usage.five) }, { length: tr("usage.week"), compact: tr("usage.weekShort"), pct: together(usage.week) }] : [];
  return (
    <Link href="/team?view=usage" aria-label={usage ? tr("rail.usageLabel", { five: percentText(rows[0].pct), week: percentText(rows[1].pct) }) : tr("usage.whatTheySpend")}
      className={cn("grid gap-3 rounded-xl px-1 py-3 text-xs outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring max-md:hidden md:mt-auto lg:px-3 lg:text-sm", !usage && "invisible")}>
      <span className="hidden font-medium lg:block">{tr("usage.title")}</span>
      {rows.map(({ length, compact, pct }) => (
        <span key={length} className="grid gap-1.5">
          <span className="flex justify-between gap-1 tabular-nums"><span className="text-muted-foreground"><span className="lg:hidden">{compact}</span><span className="hidden lg:inline">{length}</span></span><span className="font-medium">{percentText(pct)}</span></span>
          <Meter pct={pct} />
        </span>
      ))}
    </Link>
  );
}
