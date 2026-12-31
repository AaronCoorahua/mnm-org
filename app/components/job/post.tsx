"use client";
import { Ellipsis } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Face } from "@/components/common/face";
import { FileCards } from "@/components/common/file-cards";
import { RichText } from "@/components/common/rich-text";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { agent } from "@/lib/agents";
import { changeJob } from "@/lib/api";
import { duration, clock, humanRequest } from "@/lib/phrases";
import type { Job } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

const attempt = (p: Promise<unknown>) => p.catch((e: Error) => toast.error(e.message));

/** What it is doing right now, with the time it has taken. */
export function Now({ job: t }: { job: Pick<Job, "id" | "now" | "start" | "end" | "fromApp"> }) {
  return (
    <div className="flex items-baseline gap-3" role="status">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={t.now} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.16 }} className="min-w-0 truncate text-muted-foreground">{t.now}</motion.span>
      </AnimatePresence>
      <span aria-hidden className="shrink-0 text-sm text-muted-foreground tabular-nums">{duration(t.end - t.start)}</span>
      {t.fromApp && <button type="button" onClick={(e) => { e.stopPropagation(); void attempt(changeJob(t.id, "stop")); }} className="touch-target relative z-10 shrink-0 text-sm font-medium outline-none hover:underline focus-visible:underline">{tr("job.stop")}</button>}
    </div>
  );
}

function Trimmed({ children }: { children: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [length, setLength] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  useLayoutEffect(() => { const c = box.current; if (c) setLength(c.scrollHeight > 250); }, [children]);
  return (
    <>
      <div ref={box} className={cn("overflow-hidden", !isOpen && "max-h-[200px]", !isOpen && length && "fade-out", !length && "max-h-none")}><RichText className="[&_h1]:mt-4 [&_h1]:mb-1 [&_h1]:text-base [&_h2]:mt-4 [&_h2]:mb-1 [&_h2]:text-base">{children}</RichText></div>
      {length && !isOpen && <button type="button" onClick={() => setIsOpen(true)} className="touch-target relative mt-1 block font-medium outline-none hover:underline focus-visible:underline">{tr("job.readAll")}</button>}
    </>
  );
}

export function Post({ job: t }: { job: Job }) {
  const a = agent(t.agent);
  const helpers = t.team.filter((e) => e !== t.agent);
  return (
    <motion.article layout="position" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex gap-3 border-b py-6">
      <Link href={`/agent/${a.id}`} aria-label={a.name} className="h-fit rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"><Face id={a.id} px={44} spinning={t.status === "running"} /></Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <Link href={`/t/${t.id}`} className="group min-w-0 flex-1 outline-none focus-visible:underline">
            <p className="flex items-baseline gap-2"><span className="font-semibold">{a.name}</span><span className="text-sm text-muted-foreground">{t.unattended ? tr("job.startedAlone", { when: clock(t.start) }) : clock(t.start)}</span></p>
            <p className="line-clamp-2 text-muted-foreground group-hover:text-foreground">{humanRequest(t.request)}</p>
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={tr("common.moreOptions")} className="touch-target relative -mt-1 grid size-8 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Ellipsis className="size-5" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-xl">
              {t.reply && <DropdownMenuItem onClick={() => void navigator.clipboard.writeText(t.reply!).then(() => toast(tr("common.copied")), () => toast.error(tr("job.copyFailed")))}>{tr("job.copyReply")}</DropdownMenuItem>}
              <DropdownMenuItem onClick={() => void attempt(changeJob(t.id, "hide").then(() => toast(tr("job.hidden"), { action: { label: tr("common.undo"), onClick: () => void attempt(changeJob(t.id, "show")) } })))}>{tr("history.remove")}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="mt-3 space-y-4">
          {t.status === "running" ? <Now job={t} />
            : t.status === "failed" ? <p className="text-brand-text">{t.error}</p>
              : t.status === "stopped" ? <p className="text-muted-foreground">{tr(t.unattended ? "job.stoppedAlone" : "job.youStopped", { time: duration(t.end - t.start) })}</p>
                : t.reply ? <Trimmed>{t.reply}</Trimmed> : null}
          <FileCards pathList={t.files} />
          {t.status !== "running" && t.steps > 0 && (
            <Link href={`/t/${t.id}`} className="touch-target relative flex w-fit items-center gap-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:underline">
              {helpers.length > 0 && <span className="flex -space-x-1.5">{helpers.map((e) => <Face key={e} id={e} px={22} className="rounded-full ring-2 ring-background" />)}</span>}
              {tr("job.seeHow")}
            </Link>
          )}
        </div>
      </div>
    </motion.article>
  );
}
