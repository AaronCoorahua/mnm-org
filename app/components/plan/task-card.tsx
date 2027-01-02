"use client";
import { Check, ChevronDown, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AgentButton } from "@/components/common/agent-button";
import { Face } from "@/components/common/face";
import { Box } from "@/components/common/box";
import { RichText } from "@/components/common/rich-text";
import { useAsk } from "@/components/job/ask";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SheetTitle } from "@/components/ui/sheet";
import { PEOPLE, person, splitCommand } from "@/lib/agents";
import { useAddress } from "@/lib/address";
import { nameOf } from "@/lib/content";
import { writeTask, useJobs, useOrg } from "@/lib/api";
import { day, dueText, humanRequest, onDay, willRead, whoIsNext } from "@/lib/phrases";
import { column, lacks } from "@/lib/plan";
import type { AgentId, Task } from "@/lib/types";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { start } from "./plan";
import { tr } from "@/lib/i18n";

const field = "w-full rounded-xl border bg-transparent px-3 py-2.5 outline-none focus:border-foreground/30";
const FIELDS = ["title", "assignee", "start", "due", "depends_on", "fixed", "brief", "note", "result"] as const;
type DataInfo = Pick<Task, (typeof FIELDS)[number]>;

/** Removing a task also takes it out of the ones waiting for it: undoing makes them wait again. */
async function giveBack(t: Task, waiting: Task[]) {
  const { id } = await writeTask({ action: "add", data: t });
  for (const x of waiting) await writeTask({ action: "set", id: x.id, data: { depends_on: x.depends_on.split(",").map((y) => (y === t.id ? id : y)).join(",") } });
}

/** An open task: what it is, who does it, when, what goes before and exactly what the agent is told. */
export function TaskCard({ task: t, allTasks, today, onLeave }: { task?: Task; allTasks: Task[]; today: string; onLeave: () => void }) {
  const { data: jobs } = useJobs();
  const [d, setD] = useState<DataInfo>(() => (t ? { title: t.title, assignee: t.assignee, start: t.start, due: t.due, depends_on: t.depends_on, fixed: t.fixed, brief: t.brief, note: t.note, result: t.result } : { title: "", assignee: "sales", start: today, due: today, depends_on: "", fixed: "no", brief: "", note: "", result: "" }));
  const [listening, setListening] = useState(false); // The text is still changing while talking: it is not saved halfway.
  const [editing, setEditing] = useState(!t); // An open task is for reading; its fields come out only if you ask.
  const { data } = useOrg();
  const [, put] = useAddress();
  const update = (x: Partial<DataInfo>) => setD((v) => ({ ...v, ...x }));
  const ask = useAsk();
  const help = t && splitCommand(t.brief);
  const change = !t || FIELDS.some((c) => d[c] !== t[c]);
  const own = d.assignee === "owner";
  const fromOthers = own && t?.note && t.requester !== "owner"; // Whoever asked wrote it: it is read, and what happened goes separately.
  const waitsFor = d.depends_on.split(",").filter(Boolean);
  const col = t && column(t, jobs);
  const files = col === "review" ? jobs?.find((x) => x.id === t!.job)?.files : undefined;
  const left = data?.drafts.filter((b) => files?.includes(`drafts/${b.file}`)) ?? [];
  const missing = t ? lacks({ ...t, depends_on: d.depends_on }, allTasks) : [];
  const waiting = t ? allTasks.filter((x) => x.depends_on.split(",").includes(t.id)) : [];

  /** What has to be done, as a person would say it. Nothing if the title already says it. */
  const toDo = t && !(own && t.brief.startsWith("/")) && humanRequest(t.brief) !== t.title ? humanRequest(t.brief) : "";

  const save = () => (t ? writeTask({ action: "set", id: t.id, data: d }) : writeTask({ action: "add", data: d }));
  const perform = (p: Promise<unknown>, later?: () => void) => p.then(later, (e: Error) => toast.error(e.message));
  const status = (e: Task["status"]) => perform((change ? save() : Promise.resolve(undefined)).then((g) => writeTask({ action: "set", id: t!.id, data: { status: e, ...(e === "todo" ? { job: "" } : {}) } }).then((r) => { const what = [whoIsNext(r.next), g?.willRead && willRead()].filter(Boolean).join(". "); if (what) toast(tr("common.done"), { description: what }); })), onLeave);

  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void perform(save().then((r) => { if (!t) onLeave(); else if (r.willRead) toast(tr("common.saved"), { description: willRead() }); })); }}>
      <SheetTitle className="sr-only">{t?.title ?? tr("task.new")}</SheetTitle>
      {!editing && t ? <p className="pr-10 text-lg leading-snug font-semibold text-pretty">{t.title}</p> : <textarea autoFocus={!t} rows={1} value={d.title} onChange={(e) => update({ title: e.target.value.replace(/\n/g, " ") })} aria-label={tr("task.what")} placeholder={tr("task.whatQuestion")} className="field-sizing-content w-[calc(100%-2.5rem)] resize-none bg-transparent text-lg leading-snug font-semibold outline-none placeholder:text-muted-foreground" />}
      {!editing && t && <p className="!mt-1.5 flex items-center gap-2 text-muted-foreground"><Face id={t.assignee} px={24} />{person(t.assignee).name}. {col === "done" ? day(t.finished || t.due) : t.start > today ? tr("task.startsOn", { day: onDay(t.start) }) : dueText(t.due, today)}</p>}

      {t && (
        <div className="flex flex-wrap gap-2">
          {col === "todo" && !own && <AgentButton who={d.assignee as AgentId} onClick={() => void perform((change ? save() : Promise.resolve()).then(() => start([t.id])), onLeave)}>{missing.length ? tr("task.startAnyway") : t.job ? tr("common.retry") : tr("task.start")}</AgentButton>}
          {col !== "done" && (col !== "todo" || own) && col !== "doing" && <Button type="button" size="lg" disabled={listening} className="rounded-full px-5" onClick={() => void status("done")}><Check />{col === "review" ? tr("review.good") : tr("task.iDidIt")}</Button>}
          {col === "doing" && !t.job && <Button type="button" size="lg" disabled={listening} className="rounded-full px-5" onClick={() => void status("done")}><Check />{tr("task.iDidIt")}</Button>}
          {t.job && <Button size="lg" variant="outline" className="rounded-full px-5" nativeButton={false} render={<Link href={`/t/${t.job}`} />}>{col === "doing" ? tr("task.seeProgress") : tr("task.seeResult")}</Button>}
          {(col === "done" || col === "review") && <Button type="button" size="lg" variant="ghost" className="rounded-full" onClick={() => void status("todo")}>{tr("task.backToPending")}</Button>}
          {own && col === "todo" && help?.command && <AgentButton who={help.command.agent} onClick={() => ask({ command: help.command!.id, text: help.rest })}>{tr("task.withHelp")}</AgentButton>}
        </div>
      )}
      {col === "done" && t?.decide === "no" && !own && <p className="text-muted-foreground">{tr("task.closedAlone")}</p>}
      {missing.length > 0 && col === "todo" && <p className="rounded-2xl bg-muted px-4 py-3">{tr("task.missing", { titles: missing.map((x) => x.title).join("; ") })}</p>}

      {editing && <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-3">
        <span className="text-muted-foreground">{tr("task.assignee")}</span>
        <DropdownMenu>
          <DropdownMenuTrigger className="touch-target relative flex h-10 w-fit items-center gap-2 rounded-full border pr-3 pl-1.5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Face id={d.assignee} px={28} />{person(d.assignee).name}<ChevronDown className="size-4 text-muted-foreground" /></DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52 rounded-xl">{PEOPLE.map((x) => <DropdownMenuItem key={x} onClick={() => update({ assignee: x })}><Face id={x} px={22} />{person(x).name}</DropdownMenuItem>)}</DropdownMenuContent>
        </DropdownMenu>
        {t && t.requester !== t.assignee && <><span className="text-muted-foreground">{tr("task.requester")}</span><span className="flex items-center gap-2 py-1.5 pl-1.5"><Face id={t.requester} px={28} />{person(t.requester).name}</span></>}
        <label htmlFor="start" className="text-muted-foreground">{tr("task.starts")}</label>
        <input id="start" type="date" required value={d.start} onChange={(e) => update({ start: e.target.value, ...(e.target.value > d.due ? { due: e.target.value } : {}) })} className={cn(field, "w-fit")} />
        <label htmlFor="due" className="text-muted-foreground">{tr("task.ends")}</label>
        <input id="due" type="date" required min={d.start} value={d.due} onChange={(e) => update({ due: e.target.value })} className={cn(field, "w-fit")} />
        <span className="self-start pt-2 text-muted-foreground">{tr("task.after")}</span>
        <div className="space-y-1.5">
          {waitsFor.map((id) => { const x = allTasks.find((y) => y.id === id); return x && <button key={id} type="button" aria-label={tr("task.drop", { title: x.title })} title={tr("common.remove")} onClick={() => update({ depends_on: waitsFor.filter((y) => y !== id).join(",") })} className="flex w-full items-center gap-2 rounded-xl bg-muted px-2.5 py-2 text-left text-sm outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring"><Face id={x.assignee} px={20} /><span className="min-w-0 flex-1 truncate">{x.title}</span><X className="size-4 shrink-0 text-muted-foreground" /></button>; })}
          <DropdownMenu>
            <DropdownMenuTrigger className="touch-target relative flex h-9 items-center gap-1 text-muted-foreground outline-none hover:text-foreground focus-visible:underline">{waitsFor.length ? tr("task.addAnother") : tr("task.none")}<ChevronDown className="size-4" /></DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-80 w-80 overflow-y-auto rounded-xl">{allTasks.filter((x) => x.id !== t?.id && !waitsFor.includes(x.id) && x.status !== "done").map((x) => <DropdownMenuItem key={x.id} onClick={() => update({ depends_on: [...waitsFor, x.id].join(",") })}><Face id={x.assignee} px={22} /><span className="truncate">{x.title}</span></DropdownMenuItem>)}</DropdownMenuContent>
          </DropdownMenu>
        </div>
        {waitsFor.length > 0 && col !== "done" && (
          <>
            <label htmlFor="pullIn" className="self-start text-muted-foreground">{tr("task.bringForward")}</label>
            <div className="flex items-center gap-3"><Switch id="pullIn" checked={d.fixed !== "yes"} onCheckedChange={(on) => update({ fixed: on ? "no" : "yes" })} /><span className="text-sm text-muted-foreground">{d.fixed === "yes" ? tr("task.waitsForDate") : tr("task.mayStartEarly")}</span></div>
          </>
        )}
      </div>}

      {left.length > 0 && <div className="space-y-1.5"><p className="text-muted-foreground">{tr("task.left")}</p>{left.map((b) => <button key={b.file} type="button" onClick={() => put({ draft: b.file, task: undefined })} className="block w-full rounded-xl border px-3 py-2.5 text-left font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">{nameOf(b, data!.content) ?? tr("common.untitled")}</button>)}</div>}
      {!editing && t ? toDo && <div className="space-y-1.5"><p className="text-muted-foreground">{tr("task.whatToDo")}</p><RichText className="[&_li]:whitespace-pre-line [&_p]:whitespace-pre-line">{toDo}</RichText></div>
        : <Box label={own ? tr("task.whatToDo") : tr("task.whatToSay")} current={d.brief} put={(x) => update({ brief: x })} onVoiceChange={setListening} hint={d.title || tr("task.emptyMeansTitle")} />}
      {fromOthers ? <div className="space-y-1.5"><p className="text-muted-foreground">{tr("task.noteFrom", { name: person(t.requester).name })}</p><p className="rounded-xl bg-muted px-3 py-2.5 break-words whitespace-pre-wrap">{t.note}</p></div>
        : editing && <Box label={tr("common.notes")} current={d.note} put={(x) => update({ note: x })} onVoiceChange={setListening} hint={own ? tr("task.noteHint") : waiting.length ? tr("task.willReadIt", { name: person(waiting[0].assignee).name }) : tr("task.noteHint")} />}
      {own && t && <Box label={tr("task.whatHappened")} current={d.result} put={(x) => update({ result: x })} onVoiceChange={setListening} hint={waiting.length ? tr("task.willReadIt", { name: person(waiting[0].assignee).name }) : tr("task.noteHint")} />}
      {waiting.length > 0 && <div><p className="mb-1.5 text-muted-foreground">{tr("task.thenComes")}</p>{waiting.map((x) => <p key={x.id} className="flex items-center gap-2 py-1"><Face id={x.assignee} px={24} /><span className="flex-1 truncate">{x.title}</span><span className="text-sm text-muted-foreground">{day(x.start)}</span></p>)}</div>}

      <div className="sticky -bottom-6 -mx-1 flex items-center gap-2 border-t bg-popover px-1 py-4 sm:-bottom-8">
        {(editing || change) && <Button type="submit" size="lg" variant={t ? "outline" : "default"} disabled={!change || !d.title.trim() || listening} className="rounded-full px-5">{t ? tr("common.saveChanges") : tr("task.addToPlan")}</Button>}
        {t && !editing && <Button type="button" size="lg" variant="ghost" className="rounded-full" onClick={() => setEditing(true)}>{tr("common.change")}</Button>}
        {t && <Button type="button" size="lg" variant="ghost" className="ml-auto rounded-full text-muted-foreground" onClick={() => void perform(writeTask({ action: "remove", id: t.id }), () => { onLeave(); toast(tr("task.removed"), { action: { label: tr("common.undo"), onClick: () => void perform(giveBack(t, waiting)) } }); })}><Trash2 />{tr("common.remove")}</Button>}
      </div>
    </form>
  );
}
