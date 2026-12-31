import { Bar } from "@/components/common/skeleton";
import type { Pace as Data } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

const grid = "grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4";
/** Its place while it arrives. Goes inside `Loading`. */
export const PaceLoading = ({ className }: { className?: string }) => <span className={cn(grid, className)}>{[0, 1, 2, 3].map((i) => <span key={i} className="h-16"><Bar className="h-1" /><Bar className="mt-4 h-4 w-14" /><Bar className="mt-3 h-3 w-24" /></span>)}</span>;

/** How the week is going against what we set out to do, at a glance. */
export function Pace({ data, className }: { data: Data[]; className?: string }) {
  if (!data.length) return null;
  return (
    <dl aria-label={tr("common.thisWeek")} className={cn(grid, className)}>
      {data.map((r) => (
        <div key={r.what} className="flex flex-col-reverse justify-end gap-1">
          <dt className="text-sm text-muted-foreground">{r.what}</dt>
          <dd className="space-y-2"><span aria-hidden className="block h-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-foreground transition-[width] duration-500" style={{ width: `${Math.min(100, (r.count / r.goal) * 100)}%` }} /></span><span><span className="text-lg font-semibold tabular-nums">{r.count}</span><span className="text-muted-foreground"> {tr("pace.of", { n: r.goal })}</span></span></dd>
        </div>
      ))}
    </dl>
  );
}
