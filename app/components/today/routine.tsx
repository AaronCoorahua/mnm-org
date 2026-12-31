"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AgentButton } from "@/components/common/agent-button";
import { Face } from "@/components/common/face";
import { RichText } from "@/components/common/rich-text";
import { Box } from "@/components/common/box";
import { Now } from "@/components/job/post";
import { Button } from "@/components/ui/button";
import { changeJob, launchJob, useJobs } from "@/lib/api";
import { routine } from "@/lib/today";
import type { Job } from "@/lib/types";
import { tr } from "@/lib/i18n";

/** The last request of a daily routine not yet marked as read. */
export function useRoutine(which: "today" | "wrap-up"): Job | undefined {
  const { data } = useJobs();
  const t = data?.find((x) => routine(x, which));
  return t && !t.seen && t.status !== "stopped" ? t : undefined;
}

export const askRoutine = (text: string) => launchJob({ text }).then(() => true, (e: Error) => { toast.error(e.message); return false; });

/** What Coordination replies, on the same screen where it was asked. */
export function Answer({ job: t }: { job: Job }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3 rounded-3xl bg-muted/60 p-5">
      <Face id="coordinator" px={36} spinning={t.status === "running"} />
      <div className="min-w-0 flex-1 pt-1.5">
        {t.status === "running" ? <Now job={t} /> : (
          <>
            {t.status === "failed" ? <p className="text-brand-text">{t.error}</p> : <RichText>{t.reply ?? ""}</RichText>}
            <div className="mt-4 flex gap-1"><Button size="lg" variant="outline" className="rounded-full px-4" onClick={() => void changeJob(t.id, "seen").catch((e: Error) => toast.error(e.message))}>{tr("review.read")}</Button><Button size="lg" variant="ghost" className="rounded-full" nativeButton={false} render={<Link href={`/t/${t.id}`} />}>{tr("review.answer")}</Button></div>
          </>
        )}
      </div>
    </motion.div>
  );
}

/** At the end of the day you tell what happened outside the app and Coordination files it: customers, plan and cash. */
export function Closing() {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [listening, setListening] = useState(false);
  const t = useRoutine("wrap-up");
  if (t) return <Answer job={t} />;
  return (
    <form onSubmit={async (e) => { e.preventDefault(); setSubmitting(true); if (await askRoutine(`/wrap-up ${text.trim()}`)) setText(""); setSubmitting(false); }}>
      <Box name={tr("today.whatHappened")} hint={tr("routine.example")} current={text} put={setText} disabled={submitting} onVoiceChange={setListening} />
      <div className="mt-2 flex items-center justify-between gap-4"><p className="text-sm text-muted-foreground">{tr("routine.hint")}</p><AgentButton type="submit" who="coordinator" disabled={!text.trim() || submitting || listening}>{tr("routine.save")}</AgentButton></div>
    </form>
  );
}
