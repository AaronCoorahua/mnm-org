"use client";
import { X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Face } from "@/components/common/face";
import { Box } from "@/components/common/box";
import { Button } from "@/components/ui/button";
import { person } from "@/lib/agents";
import { writeCustomer } from "@/lib/api";
import { stage, willRead, dayInside } from "@/lib/phrases";
import type { Activity } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr, rich } from "@/lib/i18n";

const TYPES = ["note", "reply", "call", "meeting", "message", "introduction"] as const;
const nameOf = (x: Activity["type"]) => (x === "stage" ? "" : tr(`history.${x}`));
const failed = (e: Error) => void toast.error(e.message);

function DoneMark({ x }: { x: Activity }) {
  const [from, to] = x.type === "stage" ? x.what.split(" > ") : [];
  const record = () => writeCustomer({ action: "record", id: x.customer, data: { what: x.what, type: x.type, date: x.date } });
  const takeOut = () => writeCustomer({ action: "erase", id: x.id }).then(() => toast(tr("history.removed"), { action: { label: tr("common.undo"), onClick: () => void record().catch(failed) } }), failed);
  return (
    <li className="group/h flex gap-3 py-2.5">
      <Face id={x.who} px={28} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <p className="break-words whitespace-pre-line">{to ? rich("customer.moved", { from: stage(from).toLowerCase(), to: stage(to).toLowerCase(), b: (y) => <span className="font-medium">{y}</span> }) : x.what}</p>
        <p className="text-sm text-muted-foreground">{[nameOf(x.type), x.who === "owner" && x.type !== "stage" ? tr("customer.you") : person(x.who).name, dayInside(x.date)].filter(Boolean).join(", ")}</p>
      </div>
      {x.who === "owner" && x.type !== "stage" && <button type="button" onClick={() => void takeOut()} aria-label={tr("history.remove")} title={tr("common.remove")} className="touch-target relative grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground opacity-0 outline-none group-hover/h:opacity-100 hover:bg-muted focus-visible:opacity-100 pointer-coarse:opacity-100"><X className="size-4" /></button>}
    </li>
  );
}

/** Everything that has happened with a customer, and where to write down what just happened. */
export function History({ customer, entries }: { customer: string; entries: Activity[] }) {
  const [what, setWhat] = useState("");
  const [type, setType] = useState<Activity["type"]>("note");
  const [keeps, setKeeps] = useState(false);
  const [listening, setListening] = useState(false);
  const record = async () => {
    if (!what.trim() || keeps || listening) return;
    setKeeps(true);
    try { const r = await writeCustomer({ action: "record", id: customer, data: { what: what.trim(), type } }); if (r.willRead) toast(tr("history.saved"), { description: willRead() }); setWhat(""); setType("note"); } catch (e) { failed(e as Error); } finally { setKeeps(false); }
  };
  return (
    <section>
      <h3 className="mb-2 font-semibold">{tr("history.title")}</h3>
      <form onSubmit={(e) => { e.preventDefault(); void record(); }} className={cn("rounded-3xl border py-1 pr-1 pl-4 transition-colors focus-within:border-foreground/30", what && "pb-3")}>
        <Box loose name={tr("history.whatHappened")} hint={tr("history.whatHappened")} current={what} put={setWhat} disabled={keeps} onVoiceChange={setListening} onSend={() => void record()} />
        {what && (
          <div className="mt-2 -ml-2 flex flex-wrap items-center gap-1 pr-2">
            {TYPES.map((x) => <button key={x} type="button" aria-pressed={x === type} onClick={() => setType(x)} className={cn("touch-target relative h-8 rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", x === type ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted")}>{nameOf(x)}</button>)}
            <Button type="submit" size="sm" disabled={keeps || listening || !what.trim()} className="ml-auto rounded-full px-4">{tr("history.add")}</Button>
          </div>
        )}
      </form>
      <ul className="mt-2">{entries.map((x) => <DoneMark key={x.id} x={x} />)}</ul>
      {!entries.length && <p className="py-2 text-muted-foreground">{tr("history.none")}</p>}
    </section>
  );
}
