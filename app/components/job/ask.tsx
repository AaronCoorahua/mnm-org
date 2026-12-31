"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { toast } from "sonner";
import { usePanel } from "@/components/common/panel";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { agent } from "@/lib/agents";
import type { AgentId } from "@/lib/types";
import { Composer } from "./composer";
import { tr } from "@/lib/i18n";

/** It started on another screen: say who and offer to go and see it. */
export const notifyStarted = (who: AgentId, view: () => void) => toast(tr("ask.already", { name: agent(who).name }), { action: { label: tr("common.see"), onClick: view } });

type Initial = { command?: string; text?: string; agent?: AgentId };
const Context = createContext<(i?: Initial) => void>(() => {});
/** Opens the box where an agent is asked for something, from any screen and with whatever is known already typed. With a panel open, right there. */
export const useAsk = () => useContext(Context);

export function Ask({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [initial, setInitial] = useState<Initial & { turnCount: number }>({ turnCount: 0 });
  const router = useRouter();
  const panel = usePanel();
  const title = (i: Initial) => (i.agent ? tr("ask.askSomeone", { name: agent(i.agent).name }) : tr("ask.whatNeed"));
  const sentText = (close: () => void) => (id: string, who: AgentId) => { close(); notifyStarted(who, () => router.push(`/t/${id}`)); };
  const open = (i: Initial = {}) => {
    if (panel.put(<><h2 className="mb-5 text-lg font-semibold">{title(i)}</h2><Composer focusNow agent={i.agent} initial={i} onSubmitted={sentText(panel.takeOut)} /></>)) return;
    setInitial((v) => ({ ...i, turnCount: v.turnCount + 1 })); setIsOpen(true);
  };
  return (
    <Context.Provider value={open}>
      {children}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-h-[88dvh] gap-5 overflow-y-auto rounded-3xl p-6 text-base sm:max-w-xl">
          <DialogTitle className="pr-8 text-lg font-semibold">{title(initial)}</DialogTitle>
          <Composer key={initial.turnCount} focusNow agent={initial.agent} initial={initial} onSubmitted={sentText(() => setIsOpen(false))} />
        </DialogContent>
      </Dialog>
    </Context.Provider>
  );
}
