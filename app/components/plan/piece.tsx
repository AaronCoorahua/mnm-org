"use client";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AgentButton } from "@/components/common/agent-button";
import { Box } from "@/components/common/box";
import { Sources } from "@/components/common/sources";
import { Video } from "@/components/common/video";
import { useViewer } from "@/components/common/viewer";
import { Draft } from "@/components/drafts/draft";
import { useAsk } from "@/components/job/ask";
import { Now } from "@/components/job/post";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { person } from "@/lib/agents";
import { writePiece, useJobs } from "@/lib/api";
import { draftOf, formatName, progress, videosIn } from "@/lib/content";
import { daysAway, dayInside, onDay } from "@/lib/phrases";
import { column } from "@/lib/plan";
import { myDay } from "@/lib/today";
import type { AgentId, Org, Piece } from "@/lib/types";
import { tr } from "@/lib/i18n";
import { start } from "./plan";

const field = "w-full rounded-xl border bg-transparent px-3 py-2.5 outline-none focus:border-foreground/30";
const failure = (e: Error) => void toast.error(e.message);
export const what = (p: Piece) => (p.channel ? tr("piece.for", { format: formatName(p), channel: p.channel }) : formatName(p));
const footer = "sticky -bottom-6 mt-6 flex flex-wrap items-center gap-2 border-t bg-popover py-4 sm:-bottom-8";

/** An idea or a piece nobody has started can be changed: what it starts with, its day and what it is about. */
function Change({ p, today, onLeave, onCancel }: { p: Piece; today: string; onLeave: () => void; onCancel?: () => void }) {
  const [d, setD] = useState({ hook: p.hook, date: p.date, idea: p.idea });
  const [listening, setListening] = useState(false);
  const idea = p.status === "idea", same = d.hook === p.hook && d.date === p.date && d.idea === p.idea;
  return (
    <form className="flex min-h-full flex-col" onSubmit={(e) => { e.preventDefault(); void writePiece({ action: "set", id: p.id, data: { ...d, hook: d.hook.trim(), idea: d.idea.trim(), ...(idea && d.date ? { status: "planned" } : {}) } }).then(onLeave, failure); }}>
      <SheetTitle className="mb-2 pr-10 font-normal text-muted-foreground">{what(p)}</SheetTitle>
      <div className="flex-1 space-y-6">
        <textarea rows={1} value={d.hook} onChange={(e) => setD({ ...d, hook: e.target.value.replace(/\n/g, " ") })} aria-label={tr("piece.hook")} className={`${field} field-sizing-content resize-none text-lg leading-snug font-semibold`} />
        <label className="block space-y-1.5"><span className="text-muted-foreground">{idea ? tr("piece.setADay") : tr("piece.goesOut")}</span><input type="date" min={today} required={!idea} value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} className={`${field} block w-fit`} /></label>
        <Box label={tr("piece.about")} current={d.idea} put={(x) => setD({ ...d, idea: x })} onVoiceChange={setListening} hint={tr("piece.aboutHint")} />
      </div>
      <div className={footer}>
        <Button type="submit" size="lg" disabled={listening || same || !d.hook.trim()} className="rounded-full px-5">{tr("common.save")}</Button>
        {onCancel && <Button type="button" size="lg" variant="ghost" onClick={onCancel} className="rounded-full">{tr("common.cancel")}</Button>}
        {idea && <Remove p={p} onLeave={onLeave} />}
      </div>
    </form>
  );
}

function Remove({ p, onLeave }: { p: Piece; onLeave: () => void }) {
  const put = (status: Piece["status"]) => writePiece({ action: "set", id: p.id, data: { status } });
  return <Button type="button" size="lg" variant="ghost" className="ml-auto rounded-full text-muted-foreground" onClick={() => void put("discarded").then(() => { onLeave(); toast(tr("piece.dropped"), { action: { label: tr("common.undo"), onClick: () => void put(p.status).catch(failure) } }); }, failure)}>{tr("common.remove")}</Button>;
}

/** Already out: how it went, which is what Growth plans the next ones with. */
function Told({ p, org: o, onLeave }: { p: Piece; org: Org; onLeave: () => void }) {
  const [result, setResult] = useState(p.result);
  const [listening, setListening] = useState(false);
  const { open } = useViewer();
  const text = draftOf(p, o.sent);
  return (
    <form className="flex min-h-full flex-col" onSubmit={(e) => { e.preventDefault(); void writePiece({ action: "set", id: p.id, data: { result: result.trim() } }).then(onLeave, failure); }}>
      <SheetTitle className="mb-2 pr-10 font-normal text-muted-foreground">{p.published_on ? tr(Math.abs(daysAway(p.published_on)) < 2 ? "piece.exited" : "piece.exitedOn", { what: what(p), day: dayInside(p.published_on) }) : what(p)}</SheetTitle>
      <div className="flex-1 space-y-6">
        <p className="text-lg leading-snug font-semibold">{p.hook}</p>
        <Box label={tr("piece.howDidItGo")} current={result} put={setResult} onVoiceChange={setListening} hint={tr("piece.resultExample")} />
        {p.learned && <div className="space-y-1.5"><p className="text-muted-foreground">{tr("piece.lesson")}</p><p>{p.learned}</p></div>}
      </div>
      <div className={footer}>
        <Button type="submit" size="lg" disabled={listening || !result.trim() || result.trim() === p.result} className="rounded-full px-5">{tr("common.save")}</Button>
        {text && <Button type="button" size="lg" variant="ghost" className="rounded-full" onClick={() => open(`drafts/${text.file}`)}>{tr("piece.seeOut")}</Button>}
      </div>
    </form>
  );
}

/** A piece that is not finished: what is missing, who is on it and when. Nothing to fill in. */
function Coming({ p, org: o, onChange, onLeave }: { p: Piece; org: Org; onChange: () => void; onLeave: () => void }) {
  const { data: jobs } = useJobs();
  const ask = useAsk();
  const t = o.tasks.find((x) => x.id === p.task), job = jobs?.find((x) => x.id === t?.job), col = t && column(t, jobs);
  const state = progress(p, { tasks: o.tasks, jobs, drafts: o.drafts, files: o.files, today: o.today });
  const video = videosIn(job?.files, o.files)[0];
  const who = t && t.assignee !== "owner" ? (t.assignee as AgentId) : undefined, name = who && person(who).name;
  const stuck = col === "todo" && Boolean(t?.job);
  return (
    <div className="flex min-h-full flex-col">
      <SheetTitle className="mb-2 pr-10 font-normal text-muted-foreground">{what(p)}{p.date && <span className="block font-medium text-foreground">{tr(p.date < o.today ? "piece.wasDue" : "piece.goesOutDay", { day: onDay(p.date) })}</span>}</SheetTitle>
      <div className="flex-1 space-y-5">
        <p className="text-lg leading-snug font-semibold">{p.hook}</p>
        {state === "no_text" && video && <Video path={video} />}
        <div>
          <p className="font-medium">{tr(state === "no_text" ? "piece.videoNoText" : p.format === "video" ? "piece.noVideoYet" : "piece.noTextYet")}</p>
          {stuck ? <p className="text-brand-text">{tr(job?.status === "stopped" ? "job.youStoppedShort" : "review.failed", { name: name ?? "" })}</p>
            : col === "doing" && job ? <Now job={job} />
              : col === "todo" && name && <p className="text-muted-foreground">{tr("piece.startsOn", { name, day: onDay(t!.start < o.today ? o.today : t!.start) })}</p>}
        </div>
        {p.idea && <div className="space-y-1.5"><p className="text-muted-foreground">{tr("piece.about")}</p><p className="whitespace-pre-line">{p.idea}</p></div>}
        <Sources text={p.source} />
      </div>
      <div className={footer}>
        {state === "no_text" ? <AgentButton who="growth" onClick={() => ask({ agent: "growth", text: tr("piece.askText", { hook: p.hook, id: p.id, video: video ?? "" }) })}>{tr("piece.askForText")}</AgentButton>
          : col === "todo" && who ? <AgentButton who={who} onClick={() => void start([t!.id]).then(onLeave)}>{stuck ? tr("common.retry") : tr("piece.startNow")}</AgentButton>
            : t?.job && <Button size="lg" variant="outline" className="rounded-full px-5" nativeButton={false} render={<Link href={`/t/${t.job}`} />}>{col === "doing" ? tr("task.seeProgress") : tr("task.seeResult")}</Button>}
        <Button type="button" size="lg" variant="ghost" className="rounded-full" onClick={onChange}>{tr("piece.change")}</Button>
        <Remove p={p} onLeave={onLeave} />
      </div>
    </div>
  );
}

/** What opens when a piece is tapped: the finished thing if there is one, and if not, how it is going. */
export function PiecePanel({ p, org: o, onLeave }: { p: Piece; org: Org; onLeave: () => void }) {
  const { data: jobs } = useJobs();
  const [changing, setChanging] = useState(false);
  const text = draftOf(p, o.drafts);
  if (p.status === "published") return <Told p={p} org={o} onLeave={onLeave} />;
  if (text) return <Draft key={`${text.file}${text.date}`} draft={text} sent={false} from={myDay(o, jobs).review.find((r) => r.draft === text)} onLeave={onLeave} />;
  if (p.status === "idea" || changing) return <Change p={p} today={o.today} onLeave={onLeave} onCancel={changing ? () => setChanging(false) : undefined} />;
  return <Coming p={p} org={o} onChange={() => setChanging(true)} onLeave={onLeave} />;
}
