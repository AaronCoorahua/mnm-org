import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import type { AgentId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Face } from "./face";

/** A button with a face puts an agent to work and spends from your account. One without a face belongs to the app: instant and free. It is the only signal, so no screen breaks it. */
export function AgentButton({ who, className, children, ...p }: { who: AgentId | AgentId[] } & ComponentProps<typeof Button>) {
  return (
    <Button type="button" size="lg" variant="outline" className={cn("rounded-full pr-4 pl-1.5", className)} {...p}>
      <span className="flex -space-x-2">{[...new Set([who].flat())].slice(0, 4).map((q) => <Face key={q} id={q} px={24} className="rounded-full ring-2 ring-background" />)}</span>
      {children}
    </Button>
  );
}
