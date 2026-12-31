"use client";
import { UsersRound } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { ModelPicker } from "@/components/agent/model-picker";
import { AgentButton } from "@/components/common/agent-button";
import { Face } from "@/components/common/face";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { AGENTS, agent } from "@/lib/agents";
import { useJobs } from "@/lib/api";
import type { AgentId } from "@/lib/types";
import { Feed } from "./feed";
import { useAsk } from "./ask";
import { tr } from "@/lib/i18n";

const one = "group flex w-[72px] flex-col whitespace-nowrap sm:w-[66px] items-center gap-1.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring";
const face = "transition-transform duration-200 ease-smooth group-hover:scale-105 group-active:scale-95";

/** The team at the very top: a face opens what they have done. The colored ring spinning on whoever is working. */
export function Stories() {
  const { data } = useJobs();
  const working = new Set(data?.filter((t) => t.status === "running").flatMap((t) => t.team));
  return (
    <nav aria-label={tr("team.yours")} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:justify-between sm:gap-0 sm:overflow-visible sm:px-0">
      {AGENTS.map((a, i) => (
        <motion.div key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
          <Link href={`/?agent=${a.id}`} scroll={false} className={one}>
            <span className={face}><Face id={a.id} px={62} ring spinning={working.has(a.id)} /></span>
            <span className="text-xs">{a.name}</span>
            {working.has(a.id) && <span className="sr-only">{tr("team.isWorking")}</span>}
          </Link>
        </motion.div>
      ))}
      <Link href="/?agent=all" scroll={false} className={one}><span className={`grid size-[62px] place-items-center rounded-full bg-muted ${face}`}><UsersRound className="size-6" strokeWidth={1.75} /></span><span className="text-xs">{tr("common.all")}</span></Link>
    </nav>
  );
}

/** What one has done, or everyone, without leaving Today. */
export function AgentPanel({ id }: { id: AgentId | "all" }) {
  const ask = useAsk();
  if (id === "all") return <><SheetTitle className="mb-4 pr-10 text-lg font-semibold">{tr("feed.title")}</SheetTitle><Feed /></>;
  const a = agent(id);
  return (
    <>
      <div className="flex items-center gap-4 pr-10"><Face id={id} px={60} /><div><SheetTitle className="text-lg font-semibold">{a.name}</SheetTitle><p className="text-muted-foreground">{a.phrase}</p><ModelPicker id={id} /></div></div>
      <div className="mt-5 flex gap-1 border-b pb-5"><AgentButton who={id} onClick={() => ask({ agent: id })}>{tr("team.ask")}</AgentButton><Button size="lg" variant="ghost" className="rounded-full" nativeButton={false} render={<Link href={`/agent/${id}`} />}>{tr("team.filesAndInstructions")}</Button></div>
      <Feed from={id} />
    </>
  );
}
