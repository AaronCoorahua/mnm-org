import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

export const Bar = ({ className }: { className?: string }) => <span className={cn("block h-3.5 rounded-full bg-muted", className)} />;

/** What is seen while data arrives: the shape of what is coming, still. If it arrives within 300 ms nothing is drawn, only its place is kept. */
export function Loading({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div role="status" className={cn("show-late", className)}><span className="sr-only">{tr("common.loading")}</span>{children}</div>;
}

/** Rows with a face, a title and what goes below, as tall as the real ones. */
export function RowsLoading({ rows = 4, face = 44, className }: { rows?: number; face?: number; className?: string }) {
  return Array.from({ length: rows }, (_, i) => (
    <span key={i} className={cn("flex items-center gap-4 py-3", className)}>
      <span className="shrink-0 rounded-full bg-muted" style={{ width: face, height: face }} />
      <span className="flex-1 space-y-2.5"><Bar className={i % 2 ? "w-1/2" : "w-2/3"} /><Bar className="h-3 w-1/3" /></span>
    </span>
  ));
}

/** A long text that has not arrived yet. */
export const TextLoading = ({ className }: { className?: string }) => <Loading className={cn("space-y-3.5", className)}><Bar /><Bar className="w-11/12" /><Bar className="w-full" /><Bar className="w-3/5" /></Loading>;
