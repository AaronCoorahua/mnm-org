"use client";
import { BookOpen, Calculator, ChevronRight, Globe, Lightbulb, ListChecks, MessageCircle, PencilLine, Search, UsersRound, Wrench, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Face } from "@/components/common/face";
import { RichText } from "@/components/common/rich-text";
import { useViewer } from "@/components/common/viewer";
import { agent } from "@/lib/agents";
import { groupSteps, type Group } from "@/lib/phrases";
import type { AgentId, Step, StepType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

const ICONS: Record<StepType, LucideIcon> = { read: BookOpen, searched: Search, web: Globe, opened: Globe, wrote: PencilLine, noted: ListChecks, checked: Calculator, thought: Lightbulb, said: MessageCircle, asked: UsersRound, other: Wrench };

function Detail({ step: p }: { step: Step }) {
  const { open, locate } = useViewer();
  if (p.detail?.startsWith("http")) return <a href={p.detail} target="_blank" rel="noreferrer" className="block truncate hover:text-foreground hover:underline">{p.detail.replace(/^https?:\/\/(www\.)?/, "")}</a>;
  if (p.path && locate(p.path)) return <button type="button" onClick={() => open(p.path!)} className="block max-w-full truncate text-left hover:text-foreground hover:underline">{p.path}</button>;
  return <p className="whitespace-pre-wrap break-words">{p.detail ?? p.path ?? p.text}</p>;
}

function Line({ group: g }: { group: Group }) {
  const [isOpen, setIsOpen] = useState(false);
  const p = g.steps[0];
  const Icon = ICONS[p.type];
  if (p.type === "said") return <li className="py-2 text-foreground"><RichText>{p.text}</RichText></li>;
  if (p.type === "thought") return (
    <li className="flex gap-3 py-1.5"><Icon className="mt-1 size-4 shrink-0" />
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className={cn("min-w-0 text-left whitespace-pre-line break-words italic hover:text-foreground", !isOpen && "line-clamp-2")}>{p.detail!.replace(/\*\*/g, "")}</button>
    </li>
  );
  const collapsible = g.steps.length > 1 || Boolean(p.detail || p.path);
  return (
    <li className="py-1.5">
      <button type="button" disabled={!collapsible} aria-expanded={collapsible ? isOpen : undefined} onClick={() => setIsOpen(!isOpen)} className="touch-target relative flex max-w-full items-center gap-3 text-left outline-none enabled:hover:text-foreground focus-visible:underline disabled:cursor-default">
        <Icon className="size-4 shrink-0" /><span className="truncate">{g.text}</span>
        {g.steps.some((x) => x.failed) && <span className="shrink-0 text-sm opacity-70">{g.steps.length > 1 ? tr("steps.oneFailed") : tr("steps.triedAnother")}</span>}
        {collapsible && <ChevronRight className={cn("size-3.5 shrink-0 transition-transform duration-200", isOpen && "rotate-90")} />}
      </button>
      <AnimatePresence initial={false}>
        {isOpen && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden"><div className="space-y-1 pt-2 pl-7 text-sm">{g.steps.map((x) => <Detail key={x.id} step={x} />)}</div></motion.div>}
      </AnimatePresence>
    </li>
  );
}

const List = ({ steps }: { steps: Step[] }) => (
  <ol>{groupSteps(steps).map((g) => <motion.div key={g.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}><Line group={g} /></motion.div>)}</ol>
);

/** What a helping agent did: its face, how far along it is and, when opened, all its steps. */
function Helper({ id, steps }: { id: AgentId; steps: Step[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const lastOne = steps.filter((p) => p.type !== "thought" && p.type !== "said").at(-1);
  return (
    <div className="py-1.5">
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex w-full items-center gap-3 text-left outline-none hover:text-foreground focus-visible:underline">
        <Face id={id} px={28} className="-ml-1.5" /><span className="font-medium text-foreground">{agent(id).name}</span>
        <span className="min-w-0 truncate">{lastOne?.text ?? tr("steps.thinking")}</span><ChevronRight className={cn("size-3.5 shrink-0 transition-transform duration-200", isOpen && "rotate-90")} />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden"><div className="mt-1 pl-7"><List steps={steps} /></div></motion.div>}
      </AnimatePresence>
    </div>
  );
}

/** What it went through, in sentences. Helpers go in their own block, where they started, even if they worked at the same time. */
export function Steps({ steps, from }: { steps: Step[]; from: AgentId }) {
  const groups: { who: AgentId; steps: Step[] }[] = [];
  const withHelp = steps.some((p) => p.agent !== from);
  for (const p of steps) {
    // Asking for help and the helper's block say the same thing.
    if (withHelp && p.type === "asked") continue;
    const group = p.agent === from ? (groups.at(-1)?.who === from ? groups.at(-1) : undefined) : groups.find((t) => t.who === p.agent);
    if (group) group.steps.push(p);
    else groups.push({ who: p.agent, steps: [p] });
  }
  return <div className="text-muted-foreground">{groups.map((t) => (t.who === from ? <List key={t.steps[0].id} steps={t.steps} /> : <Helper key={t.who} id={t.who} steps={t.steps} />))}</div>;
}
