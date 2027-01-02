"use client";
import { Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Face } from "@/components/common/face";
import { FileCards } from "@/components/common/file-cards";
import { RichText } from "@/components/common/rich-text";
import { Video } from "@/components/common/video";
import { notifyStarted } from "@/components/job/ask";
import { Composer } from "@/components/job/composer";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { agent } from "@/lib/agents";
import { changeJob, writeTask, useOrg } from "@/lib/api";
import { videosIn } from "@/lib/content";
import { humanRequest, whoIsNext } from "@/lib/phrases";
import type { Task, Job } from "@/lib/types";
import { tr } from "@/lib/i18n";

/** What an agent replied: approve it or answer right there. */
export function Review({ job: t, task, onLeave }: { job: Job; task?: Task; onLeave: () => void }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const a = agent(t.agent), videos = videosIn(t.files, useOrg().data?.files);
  const close = async () => {
    setBusy(true);
    try {
      if (task && task.status !== "done" && t.status === "done") {
        const { next } = await writeTask({ action: "set", id: task.id, data: { status: "done" } });
        if (next?.length) toast(tr("common.done"), { description: whoIsNext(next) });
      }
      else await changeJob(t.id, "seen");
      onLeave();
    } catch (e) { toast.error((e as Error).message); setBusy(false); }
  };
  return (
    <div className="flex min-h-full flex-col gap-6">
      <div className="flex items-center gap-4 pr-10"><Face id={a.id} px={48} /><div className="min-w-0"><SheetTitle className="text-lg leading-snug font-semibold text-balance">{task?.title ?? humanRequest(t.request)}</SheetTitle><p className="text-muted-foreground">{tr(t.status === "failed" ? "review.failed" : "review.finished", { name: a.name })}</p></div></div>
      <div className="flex-1 space-y-5">
        {t.status === "failed" ? <p className="text-brand-text">{t.error}</p> : t.reply && <RichText>{t.reply}</RichText>}
        {videos.map((v) => <Video key={v} path={v} />)}
        <FileCards pathList={t.files.filter((f) => !videos.includes(f))} max={12} />
        <Link href={`/t/${t.id}`} className="touch-target relative block w-fit text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:underline">{tr("job.seeHow")}</Link>
      </div>
      <div className="sticky -bottom-6 space-y-3 border-t bg-popover py-4 sm:-bottom-8">
        <Button size="lg" disabled={busy} onClick={() => void close()} className="rounded-full px-5"><Check />{t.status === "failed" ? tr("review.understood") : task ? tr("review.good") : tr("review.read")}</Button>
        <Composer resumeId={t.id} agent={t.agent} hint={tr("job.answerTo", { name: a.name })} onSubmitted={(id) => { onLeave(); notifyStarted(t.agent, () => router.push(`/t/${id}`)); }} />
      </div>
    </div>
  );
}
