"use client";
import { ArrowUp, ChevronDown, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Face } from "@/components/common/face";
import { Voice } from "@/components/common/voice";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AGENTS, COMMANDS, agent as find, command as findCommand, splitCommand, type Command } from "@/lib/agents";
import { launchJob, useOrg, useJobs } from "@/lib/api";
import { modelName } from "@/lib/phrases";
import { usually } from "@/lib/today";
import { isEngine } from "@/lib/engines";
import type { AgentId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

const flat = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

type Props = { agent?: AgentId; resumeId?: string; initial?: { command?: string; text?: string }; hint?: string; focusNow?: boolean; /** On a screen with more things: few cards, and who does it only while typing. */ compact?: boolean; onSubmitted?: (id: string, who: AgentId) => void };

/** Who will do it, with which model and how long it usually takes. If someone was already chosen, that is not repeated. */
function Who({ id, cmd, chosen }: { id: AgentId; cmd?: Command; chosen: boolean }) {
  const { data } = useOrg();
  const { data: jobs = [] } = useJobs();
  const ms = usually(jobs, (t) => { const c = splitCommand(t.request).command; return cmd ? c?.id === cmd.id : !c && t.agent === id; });
  const min = ms === undefined ? undefined : Math.round(ms / 60_000);
  const model = data?.models[id], spend = tr(isEngine(model) ? "composer.yourAccount" : "composer.yourPlan");
  return <p className="mt-3 text-sm text-muted-foreground">{chosen ? tr("composer.uses", { spend }) : tr("composer.whoDoes", { name: find(id).name, model: model ? modelName(model) : "Claude", spend })}{min !== undefined && ` ${tr("composer.usually", { n: min })}`}</p>;
}

/** Where everything is asked for. A card picks the command; just typing works too. */
export function Composer({ agent: pinnedAgent, resumeId, initial, hint, focusNow, compact, onSubmitted }: Props) {
  const [cmd, setCmd] = useState<Command | undefined>(() => findCommand(initial?.command ?? ""));
  const [text, setText] = useState(initial?.text ?? "");
  const [forWhom, setForWhom] = useState<AgentId>("coordinator");
  const canChoose = !pinnedAgent && !resumeId;
  const agent = canChoose && forWhom !== "coordinator" ? forWhom : pinnedAgent;
  const who = cmd?.agent ?? agent ?? "coordinator";
  const [submitting, setSubmitting] = useState(false);
  const [listening, setListening] = useState(false);
  const [allTasks, setShowAll] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (listening && box.current) box.current.scrollTop = box.current.scrollHeight; }, [text, listening]);
  const typed = /^\/([\w-]*)$/.exec(text)?.[1];
  const cards = resumeId || cmd ? [] : COMMANDS.filter((c) => !c.ofToday && (!agent || agent === "coordinator" || c.agent === agent) && (typed === undefined || c.id.startsWith(typed) || flat(c.label).includes(flat(typed))));
  const visible = compact && !allTasks && typed === undefined && !agent ? cards.slice(0, 3) : cards;
  const ready = Boolean(text.trim() || (cmd && !cmd.required)) && !submitting && !listening;

  async function submit() {
    const t = text.trim();
    setSubmitting(true);
    try {
      const id = await launchJob({ text: cmd ? `/${cmd.id} ${t}`.trim() : t, agent: cmd ? undefined : agent, resumeId });
      setText(""); setCmd(undefined);
      onSubmitted?.(id, who);
    } catch (e) { toast.error((e as Error).message); } finally { setSubmitting(false); }
  }
  function choose(c: Command) {
    setCmd(c);
    if (typed !== undefined) setText("");
    box.current?.focus();
  }

  return (
    <div className="min-w-0">
      <form onSubmit={(e) => { e.preventDefault(); if (ready) void submit(); }}
        className="flex items-end gap-2 rounded-3xl border bg-background p-2 pl-3 transition-[border-color,box-shadow] duration-200 focus-within:border-foreground/25 focus-within:shadow-[0_4px_24px_-8px_rgb(0_0_0/0.14)]">
        {canChoose && !cmd && (
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={tr("composer.tell", { name: find(forWhom).name })} title={tr("composer.for", { name: find(forWhom).name })} className="touch-target relative mb-0.5 -ml-1 flex h-9 shrink-0 items-center gap-1 rounded-full pr-1.5 pl-0.5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Face id={forWhom} px={32} /><ChevronDown className="size-4 text-muted-foreground" /></DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-80 rounded-xl">
              {AGENTS.map((a) => <DropdownMenuItem key={a.id} onClick={() => { setForWhom(a.id); requestAnimationFrame(() => box.current?.focus()); }} className="items-start gap-3"><Face id={a.id} px={32} /><span><span className="block font-medium">{a.name}</span><span className="block text-sm text-muted-foreground">{a.phrase}</span></span></DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <AnimatePresence initial={false}>
            {cmd && (
              <motion.span initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.16 }} className="mt-1 flex items-center gap-2 self-start rounded-full bg-muted py-1 pr-1 pl-1 text-sm font-medium">
                <Face id={cmd.agent} px={24} />{cmd.label}
                <button type="button" aria-label={tr("composer.drop", { label: cmd.label })} onClick={() => setCmd(undefined)} className="touch-target relative grid size-6 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"><X className="size-3.5" /></button>
              </motion.span>
            )}
          </AnimatePresence>
          <textarea ref={box} value={text} rows={1} maxLength={20_000} autoFocus={focusNow} readOnly={listening}
            aria-label={tr("composer.whatNeed")} placeholder={listening ? tr("voice.listening") : cmd?.hint || hint || (agent ? tr("composer.tellIt") : tr("composer.yourWords"))}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (typed !== undefined && cards[0]) choose(cards[0]); else if (ready) void submit(); }
              if (e.key === "Backspace" && !text && cmd) setCmd(undefined);
            }}
            className={cn("field-sizing-content max-h-60 w-full resize-none bg-transparent px-1 py-2 text-base outline-none transition-colors placeholder:text-muted-foreground", listening && "text-foreground/65")} />
        </div>
        <Voice text={text} put={setText} disabled={submitting} onChange={(o) => { setListening(o); if (!o) requestAnimationFrame(() => box.current?.focus()); }} />
        <button type="submit" aria-label={tr("composer.send")} disabled={!ready} className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-[background-color,opacity,transform] duration-200 hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-ring active:scale-95 disabled:bg-muted disabled:text-muted-foreground">
          <ArrowUp className="size-5" />
        </button>
      </form>
      {!resumeId && (!compact || text.trim() || cmd) && <Who id={who} cmd={cmd} chosen={pinnedAgent === who} />}
      {cards.length > 0 && (
        <div className={cn("flex gap-2", compact && !allTasks ? "no-scrollbar mt-3 overflow-x-auto py-1 max-sm:-mx-4 max-sm:px-4 sm:flex-wrap" : "mt-5 flex-wrap")}>
          {visible.map((c) => (
            <button key={c.id} type="button" disabled={submitting} onClick={() => choose(c)}
              className="touch-target relative flex h-9 shrink-0 items-center gap-2 rounded-full border pr-3 pl-1.5 text-sm whitespace-nowrap outline-none transition-[background-color,transform] duration-200 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:scale-95">
              <Face id={c.agent} px={24} />{c.label}
            </button>
          ))}
          {visible.length < cards.length && <button type="button" onClick={() => setShowAll(true)} className="touch-target relative h-9 shrink-0 rounded-full px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{tr("composer.more")}</button>}
        </div>
      )}
    </div>
  );
}
