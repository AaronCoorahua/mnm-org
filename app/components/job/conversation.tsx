"use client";
import { ArrowLeft, ChevronRight, Ellipsis } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Face } from "@/components/common/face";
import { FileCards } from "@/components/common/file-cards";
import { Bar, Loading, TextLoading } from "@/components/common/skeleton";
import { Panel } from "@/components/common/panel";
import { RichText } from "@/components/common/rich-text";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SheetTitle } from "@/components/ui/sheet";
import { agent } from "@/lib/agents";
import { changeJob, useJob } from "@/lib/api";
import { day, duration, clock, humanRequest, daysAway } from "@/lib/phrases";
import type { JobDetail, Turn } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Steps } from "./steps";
import { Now } from "./post";
import { Composer } from "./composer";
import { tr } from "@/lib/i18n";

function Exchange({ turn: u, job: t, lastOne }: { turn: Turn; job: JobDetail; lastOne: boolean }) {
  const liveRef = lastOne && t.status === "running";
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [prompt, setPrompt] = useState(false);
  const isOpen = chosen ?? liveRef;
  const end = u.steps.at(-1)?.t ?? u.t;
  return (
    <div className="space-y-6">
      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto w-fit max-w-[85%] rounded-3xl bg-muted px-4 py-2.5 whitespace-pre-wrap break-words">{humanRequest(u.request)}</motion.p>
      <div className="space-y-4">
        {(u.steps.length > 0 || u.prompt) && (
          <div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {/* ui: ok 24, not a decorative arrow: it turns when the steps open right there */}
              {u.steps.length > 0 && <button type="button" aria-expanded={isOpen} onClick={() => setChosen(!isOpen)} className="touch-target relative flex items-center gap-1 outline-none hover:text-foreground focus-visible:underline">{liveRef ? tr("job.whatItsDoing") : tr("job.worked", { time: duration(lastOne && t.turns.length === 1 ? t.end - t.start : end - u.t) })}<ChevronRight className={cn("size-4 transition-transform duration-200", isOpen && "rotate-90")} /></button>}
              {u.prompt && <button type="button" onClick={() => setPrompt(true)} className="touch-target relative outline-none hover:text-foreground focus-visible:underline">{tr("job.instructions")}</button>}
            </div>
            <AnimatePresence initial={false}>
              {isOpen && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="mt-2"><Steps steps={u.steps} from={t.agent} /></div></motion.div>}
            </AnimatePresence>
          </div>
        )}
        {liveRef && <Now job={t} />}
        {u.reply && !liveRef && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><RichText>{u.reply}</RichText></motion.div>}
        {lastOne && t.status === "failed" && <p className="text-brand-text">{t.error}</p>}
        {lastOne && t.status === "stopped" && <p className="text-muted-foreground">{tr("job.youStoppedIt")}</p>}
        {lastOne && !liveRef && <FileCards pathList={t.files} max={12} />}
      </div>
      {u.prompt && (
        <Panel isOpen={prompt} onClose={() => setPrompt(false)}><SheetTitle className="mb-5 pr-10 text-lg font-semibold">{tr("job.instructions")}</SheetTitle><RichText>{u.prompt}</RichText></Panel>
      )}
    </div>
  );
}

export function Conversation({ id }: { id: string }) {
  const { data: t, error } = useJob(id);
  const router = useRouter();
  const bottom = useRef<HTMLDivElement>(null);
  const turns = t?.turns.length ?? 0;
  useEffect(() => { if (turns > 1) bottom.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [turns]);
  const fresh = Boolean(t && !t.seen && t.status !== "running");
  useEffect(() => { if (fresh) void changeJob(id, "seen").catch(() => {}); }, [fresh, id]);
  const a = t && agent(t.agent);
  const failed = (e: Error) => void toast.error(e.message);
  const takeOut = () => changeJob(id, "hide").then(() => { router.push("/history"); toast(tr("job.hidden"), { action: { label: tr("common.undo"), onClick: () => void changeJob(id, "show").catch(failed) } }); }, failed);
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-[720px] flex-col px-4 md:min-h-[calc(100dvh-2.5rem)]">
      <header className="sticky top-0 z-30 -mx-4 flex items-center gap-3 bg-background px-4 py-4">
        <button type="button" aria-label={tr("common.back")} onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))} className="touch-target relative -ml-2 grid size-10 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="size-5" /></button>
        {a && <Link href={`/agent/${a.id}`} className="flex min-h-11 items-center gap-3 outline-none focus-visible:underline"><Face id={a.id} px={38} spinning={t.status === "running"} /><h1 className="font-semibold">{a.name}</h1></Link>}
        {t && <span className="ml-auto text-sm text-muted-foreground">{daysAway(t.start) === 0 ? clock(t.start) : tr("job.at", { day: day(t.start), time: clock(t.start) })}</span>}
        {t && t.status !== "running" && (
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={tr("common.moreOptions")} className="touch-target relative -mr-2 grid size-9 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Ellipsis className="size-5" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-xl"><DropdownMenuItem onClick={() => void takeOut()}>{tr("history.remove")}</DropdownMenuItem></DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>
      {!t && (error ? <p role="alert" className="py-20 text-center text-muted-foreground">{error.message}</p> : <><Loading className="-mt-14 flex h-10 items-center gap-3 pl-11"><span className="size-[38px] rounded-full bg-muted" /><Bar className="w-28" /></Loading><Loading className="pt-10"><span className="ml-auto block h-11 w-2/3 rounded-3xl bg-muted" /></Loading><TextLoading className="mt-8" /></>)}
      <div className="flex-1 space-y-10 py-6">{t?.turns.map((u, i) => <Exchange key={`${u.t}-${i}`} turn={u} job={t} lastOne={i === t.turns.length - 1} />)}</div>
      {t && t.status !== "running" && <div className="sticky bottom-[3.6rem] z-20 bg-background pt-2 pb-4 md:bottom-0"><Composer onSubmitted={(n) => { if (n !== id) router.replace(`/t/${n}`); }} resumeId={t.id} agent={t.agent} hint={tr("job.answerTo", { name: a!.name })} /></div>}
      <div ref={bottom} />
    </div>
  );
}
