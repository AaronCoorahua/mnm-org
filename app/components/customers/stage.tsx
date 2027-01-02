"use client";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { writeCustomer } from "@/lib/api";
import { stage } from "@/lib/phrases";
import type { Customer } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

/** From gray to green: the closer to buying, the brighter. */
const COLOR: Record<string, string> = { to_research: "#A1A1AA", to_contact: "#71717A", contacted: "#2E90FA", talking: "#6172F3", demo: "#7A5AF8", trial: "#F79009", customer: "#12B76A", lost: "#D92D20", do_not_contact: "#D92D20" };
export const Dot = ({ from }: { from: string }) => <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: COLOR[from] ?? COLOR.to_research }} />;

export const change = (a: Customer, data: Partial<Customer>) => writeCustomer({ action: "set", id: a.id, data }).then(() => true, (e: Error) => { toast.error(e.message); return false; });
/** A trial starts once it is written what has to be true, until when and who decides. */
export const hasTrialEnd = (a: Customer) => Boolean(a.trial_goal && a.trial_ends && a.trial_decider);
/** A stage change is logged in the history by itself. Closing a customer clears the next step: undoing brings it back too. */
export function move(a: Customer, e: string) {
  if (e === a.stage) return;
  void change(a, { stage: e }).then((ok) => ok && toast(`${a.company}: ${stage(e)}`, { action: { label: tr("common.undo"), onClick: () => void change(a, { stage: a.stage, next_step: a.next_step, next_date: a.next_date }) } }));
}

/** Where a customer stands. Tap to change it. `bare`: no background, for a list where every row has one. */
export function Stage({ customer: a, stages, onMove = move, bare }: { customer: Customer; stages: string[]; onMove?: typeof move; bare?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={tr("customer.stageLabel", { stage: stage(a.stage) })} onClick={(e) => e.stopPropagation()} className={cn("touch-target relative inline-flex h-8 max-w-full items-center gap-2 rounded-full pr-2 pl-3 text-sm outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring", bare ? "z-10 -ml-3" : "bg-muted font-medium")}><Dot from={a.stage} /><span className="truncate">{stage(a.stage)}</span><ChevronDown className="size-3.5 shrink-0 text-muted-foreground" /></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 rounded-xl" onClick={(e) => e.stopPropagation()}>{stages.map((e) => <DropdownMenuItem key={e} disabled={e === a.stage} onClick={() => onMove(a, e)}><Dot from={e} />{stage(e)}</DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>
  );
}
