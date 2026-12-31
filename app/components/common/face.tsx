import Image from "next/image";
import { person } from "@/lib/agents";
import type { Person } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

/** An agent's face, or yours. With `ring` it splitNames like a story; with `spinning`, it is working. */
export function Face({ id, px = 40, ring, spinning, className }: { id: Person; px?: number; ring?: boolean; spinning?: boolean; className?: string }) {
  const a = person(id);
  const edge = px > 60 ? 3 : 2;
  const face = (
    <span className="relative block size-full overflow-hidden rounded-full" style={{ background: `color-mix(in oklab, ${a.color} 16%, var(--background))` }}>
      {id === "owner" ? <span className="grid size-full place-items-center font-semibold" style={{ fontSize: px * 0.34 }}>{tr("common.you")}</span> : <Image src={`/agents/${a.id}.webp`} alt="" fill sizes={`${px}px`} unoptimized className="object-cover" />}
    </span>
  );
  if (!ring && !spinning) return <span className={cn("block shrink-0", className)} style={{ width: px, height: px }}>{face}</span>;
  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-full", className)} style={{ width: px, height: px, padding: edge }}>
      <span className={cn("absolute inset-0 rounded-full", spinning ? "story-ring" : "bg-border")} data-spinning={spinning || undefined} />
      <span className="relative block size-full rounded-full bg-background" style={{ padding: edge }}>{face}</span>
    </span>
  );
}
