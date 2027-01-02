"use client";
import { useState } from "react";
import useSWR from "swr";
import { draftType } from "@/components/drafts/types";
import { AgentButton } from "@/components/common/agent-button";
import { RichText } from "@/components/common/rich-text";
import { useViewer } from "@/components/common/viewer";
import { useAsk } from "@/components/job/ask";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { neglect, activityOf } from "@/lib/customers";
import { readFile } from "@/lib/api";
import type { Customer, Org } from "@/lib/types";
import { cn } from "@/lib/utils";
import { change, Stage, type move } from "./stage";
import { History } from "./history";
import { Initial } from "./initial";
import { tr } from "@/lib/i18n";
import { field, valueText } from "@/lib/phrases";

const box = "w-full rounded-lg border border-transparent bg-transparent px-2.5 py-2 outline-none placeholder:text-muted-foreground/70 hover:bg-muted focus:border-foreground/30 focus:bg-transparent";
type TextField = "next_step" | "next_date" | "lost_reason" | "contact" | "role" | "contact_info" | "tax_id" | "note" | "trial_goal" | "trial_ends" | "trial_decider";

/** A field edited in place and saved on leaving it. */
function Data({ a, field, text, hint, type }: { a: Customer; field: TextField; text: string; hint?: string; type?: "date" }) {
  const [v, setV] = useState(a[field]);
  const save = () => { const x = v.trim(); if (x !== a[field]) void change(a, { [field]: x }).then((ok) => { if (!ok) setV(a[field]); }); };
  const common = { id: field, value: v, onBlur: save, className: box };
  return (
    <>
      <label htmlFor={field} className="self-start pt-2 text-muted-foreground">{text}</label>
      {type ? <input {...common} type={type} onChange={(e) => setV(e.target.value)} className={cn(box, "w-fit")} />
        : <textarea {...common} rows={1} placeholder={hint ?? tr("common.add")} onChange={(e) => setV(e.target.value.replace(/\n/g, " "))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} className={cn(box, "field-sizing-content resize-none")} />}
    </>
  );
}

/** Before a trial starts: when it ends and how we will know. Without this it would just go on. */
function TrialStart({ a, today, onStart }: { a: Customer; today: string; onStart: () => void }) {
  const [d, setD] = useState({ trial_goal: a.trial_goal, trial_ends: a.trial_ends, trial_decider: a.trial_decider || a.contact });
  const [saving, setSaving] = useState(false);
  const input = "w-full rounded-xl border bg-transparent px-3 py-2.5 outline-none focus:border-foreground/30";
  const begin = async () => { setSaving(true); const ok = await change(a, { ...d, stage: "trial" }); setSaving(false); if (ok) onStart(); };
  return (
    <form className="space-y-4 rounded-2xl border p-4" onSubmit={(e) => { e.preventDefault(); void begin(); }}>
      <h3 className="font-semibold">{tr("customer.trialBefore")}</h3>
      <label className="block space-y-1.5"><span>{tr("customer.trialGoal")}</span><input autoFocus required value={d.trial_goal} placeholder={tr("customer.trialGoalHint")} onChange={(e) => setD({ ...d, trial_goal: e.target.value })} className={input} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5"><span>{tr("customer.trialEnds")}</span><input type="date" required min={today} value={d.trial_ends} onChange={(e) => setD({ ...d, trial_ends: e.target.value })} className={input} /></label>
        <label className="block space-y-1.5"><span>{tr("customer.trialDecider")}</span><input required value={d.trial_decider} onChange={(e) => setD({ ...d, trial_decider: e.target.value })} className={input} /></label>
      </div>
      <Button type="submit" size="lg" disabled={saving || !d.trial_goal.trim() || !d.trial_ends || !d.trial_decider.trim()} className="rounded-full px-5">{tr("customer.trialStart")}</Button>
    </form>
  );
}

/** Everything known about a customer, what to do next and what has happened. */
export function CustomerDetail({ customer: a, org: o, onMove, toTry, onTry }: { customer: Customer; org: Org; onMove: typeof move; /** Its trial is about to start. */ toTry: boolean; onTry: () => void }) {
  const { data: card } = useSWR(a.profile ? `/api/files?path=${encodeURIComponent(a.profile)}` : null, readFile);
  const opensRequest = useAsk();
  const { open } = useViewer();
  const asks = (command: string) => opensRequest({ command, text: a.contact ? tr("customer.about", { contact: a.contact, company: a.company }) : a.company });
  const own = (bs: Org["drafts"]) => bs.filter((b) => b.header.company?.trim().toLowerCase() === a.company.toLowerCase());
  const texts = [...own(o.drafts).map((b) => ({ b, when: tr("customer.toSend") })), ...own(o.sent).map((b) => ({ b, when: tr("customer.sent") }))];
  const bad = neglect(a, o.activity, o.today);
  const value = (name: TextField, text: string, x: { hint?: string; type?: "date" } = {}) => <Data key={`${name}${a[name]}`} a={a} field={name} text={text} {...x} />;
  return (
    <div className="space-y-7">
      <div className="flex items-center gap-4 pr-10">
        <Initial name={a.company} px={60} />
        <div className="min-w-0 space-y-1.5"><SheetTitle className="text-lg leading-tight font-semibold">{a.company}</SheetTitle><Stage customer={a} stages={o.stages} onMove={onMove} /></div>
      </div>
      {toTry && <TrialStart a={a} today={o.today} onStart={onTry} />}
      {a.stage !== "do_not_contact" && !toTry && (
        <div className="flex flex-wrap gap-2">
          <AgentButton who="sales" onClick={() => asks("email")}>{tr("customer.writeThem")}</AgentButton>
          <AgentButton who="sales" onClick={() => asks("meeting")}>{tr("customer.prepareMeeting")}</AgentButton>
        </div>
      )}
      {bad && <p className="rounded-2xl bg-muted px-4 py-3 font-medium text-brand-text">{bad}</p>}
      <div className="-mr-2.5 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-1">
        {a.stage === "lost" && value("lost_reason", tr("customer.whyNot"), { hint: tr("customer.inTheirWords") })}
        {a.stage === "trial" && <>{value("trial_goal", tr("customer.trialGoal"), { hint: tr("customer.trialGoalHint") })}{value("trial_ends", tr("customer.trialEnds"), { type: "date" })}{value("trial_decider", tr("customer.trialDecider"))}</>}
        {value("next_step", field("next_step"), { hint: tr("customer.whatsNext") })}
        {value("next_date", tr("customer.byWhen"), { type: "date" })}
        <span className="self-center text-muted-foreground">{tr("customer.priority")}</span>
        <div role="group" aria-label={tr("customer.priority")} className="flex gap-1 px-1 py-1">{(["high", "medium", "low"] as const).map((x) => <button key={x} type="button" aria-pressed={a.priority === x} onClick={() => void change(a, { priority: x })} className={cn("touch-target relative h-8 rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", a.priority === x ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted")}>{valueText("priority", x)}</button>)}</div>
        {value("contact", field("contact"))}
        {value("role", field("role"))}
        {value("contact_info", field("contact_info"))}
        {value("tax_id", field("tax_id"))}
        {value("note", tr("common.notes"))}
      </div>
      <History customer={a.id} entries={activityOf(o, a)} />
      {texts.length > 0 && <section><h3 className="mb-1 font-semibold">{tr("customer.texts")}</h3>{texts.map(({ b, when }) => <button key={b.file} type="button" onClick={() => open(`drafts/${b.file}`)} className="-mx-3 flex w-[calc(100%+1.5rem)] items-baseline gap-3 rounded-xl px-3 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><span className="min-w-0 flex-1 truncate font-medium">{b.header.subject || draftType(b)}</span><span className="shrink-0 text-sm text-muted-foreground">{when}</span></button>)}</section>}
      {card && <section className="border-t pt-6"><RichText>{card.replace(/^---\n[\s\S]*?\n---\n/, "").replace(/^\s*# .*\n/, "")}</RichText></section>}
    </div>
  );
}
