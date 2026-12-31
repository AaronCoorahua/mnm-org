"use client";
import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { changeModel, useEngines, useOrg } from "@/lib/api";
import { modelName } from "@/lib/phrases";
import { MODELS } from "@/lib/models";
import { engine } from "@/lib/engines";
import type { AgentId } from "@/lib/types";
import { tr } from "@/lib/i18n";

/** What an agent runs on: a Claude model or another program installed on this computer. Changed here, it applies from its next job. */
export function ModelPicker({ id }: { id: AgentId }) {
  const { data } = useOrg();
  const [saving, setSaving] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { data: existing } = useEngines(isOpen);
  const current = data?.models[id];
  if (!current) return <span aria-hidden className="mt-1.5 block h-8" />; // Keeps its place: nothing moves when it arrives.
  const choose = (m: string) => {
    if (m === current) return;
    setSaving(true);
    changeModel(id, m).catch((e: Error) => void toast.error(e.message)).finally(() => setSaving(false));
  };
  const others = existing?.filter((m) => m.id !== "claude" && m.installed && !m.reason) ?? [];
  const options = [...(existing && !existing[0].installed ? [] : MODELS), ...others.map((m) => ({ id: m.id, says: `${engine(m.id).account}. ${m.model || tr("profile.defaultModel")}.` }))];
  return (
    <DropdownMenu onOpenChange={setIsOpen}>
      <DropdownMenuTrigger disabled={saving} aria-label={tr("profile.uses", { model: modelName(current) })} className="touch-target relative mt-1.5 -ml-2.5 flex h-8 w-fit items-center gap-1 rounded-full px-2.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">{tr("profile.usesShort", { model: modelName(current) })}<ChevronDown className="size-4" /></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80 max-w-[calc(100vw-2rem)] rounded-xl">
        {options.map((m) => (
          <DropdownMenuItem key={m.id} onClick={() => choose(m.id)} className="items-start gap-3">
            <Check className={m.id === current ? "mt-0.5 size-4" : "invisible mt-0.5 size-4"} />
            <span><span className="block font-medium">{modelName(m.id)}</span><span className="block text-sm text-muted-foreground">{m.says}</span></span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
