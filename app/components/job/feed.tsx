"use client";
import { ChevronDown, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useDeferredValue, useState } from "react";
import { Face } from "@/components/common/face";
import { Bar, Loading } from "@/components/common/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AGENTS, agent } from "@/lib/agents";
import { useJobs } from "@/lib/api";
import { useSearch, useAddress } from "@/lib/address";
import { day, humanRequest, daysAway } from "@/lib/phrases";
import type { AgentId, Job } from "@/lib/types";
import { Post } from "./post";
import { tr } from "@/lib/i18n";

const flat = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function List({ jobs }: { jobs: Job[] }) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {jobs.flatMap((t, i) => {
        const d = day(t.start);
        const fresh = daysAway(t.start) !== 0 && d !== (i ? day(jobs[i - 1].start) : "");
        return [fresh && <motion.p layout="position" key={d} className="pt-7 text-sm font-medium text-muted-foreground">{d}</motion.p>, <Post key={t.id} job={t} />];
      })}
    </AnimatePresence>
  );
}

export const FeedLoading = () => (
  <Loading>
    {[0, 1, 2].map((i) => <span key={i} className="flex gap-3 border-b py-6"><span className="size-11 shrink-0 rounded-full bg-muted" /><span className="flex-1 space-y-3 pt-1"><Bar className="w-28" /><Bar /><Bar className="w-2/3" /></span></span>)}
  </Loading>
);

/** Day by day: everything the team has done, latest first. */
export function Feed({ from }: { from?: AgentId }) {
  const { data, error } = useJobs();
  const [p, put] = useAddress();
  const who = AGENTS.find((a) => a.id === p.get("from"))?.id;
  const setWho = (id?: AgentId) => put({ from: id });
  const [q, setQ] = useSearch();
  const [searching, setSearching] = useState(Boolean(q));
  const query = flat(useDeferredValue(q).trim());
  const chosen = from ?? who;
  const list = data?.filter((t) => (!chosen || t.team.includes(chosen)) && (!query || flat(`${humanRequest(t.request)} ${t.reply ?? ""}`).includes(query)));

  return (
    <section aria-label={tr("feed.title")}>
      {!from && (
        <div className="flex items-center gap-2">
          {searching ? (
            <label className="flex h-11 flex-1 items-center gap-3"><Search className="size-4 text-muted-foreground" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setQ(""); setSearching(false); } }} placeholder={tr("feed.searchHint")} aria-label={tr("common.search")} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" /></label>
          ) : (
              <DropdownMenu>
                <DropdownMenuTrigger aria-label={tr("common.changeWho", { who: who ? agent(who).name : tr("common.everyone") })} className="touch-target relative -ml-1 flex h-9 items-center gap-1.5 rounded-lg px-1 text-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{who ? <><Face id={who} px={20} />{agent(who).name}</> : tr("common.all")}<ChevronDown className="size-4 text-muted-foreground" /></DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-52 rounded-xl">
                  <DropdownMenuItem onClick={() => setWho(undefined)}>{tr("common.all")}</DropdownMenuItem>
                  {AGENTS.map((a) => <DropdownMenuItem key={a.id} onClick={() => setWho(a.id)}><Face id={a.id} px={22} />{a.name}</DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>
          )}
          <button type="button" aria-label={searching ? tr("common.closeSearch") : tr("common.search")} onClick={() => { setQ(""); setSearching(!searching); }} className="touch-target relative ml-auto grid size-9 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">{searching ? <X className="size-[18px]" /> : <Search className="size-[18px]" />}</button>
        </div>
      )}
      {error && !data ? <p className="py-14 text-center text-muted-foreground">{error.message}</p>
        : !list ? <FeedLoading />
          : list.length ? <List jobs={list} />
            : <p className="py-14 text-center text-muted-foreground">{query ? tr("feed.nothingWith", { q: q.trim() }) : chosen ? tr("feed.nothingYet", { name: agent(chosen).name }) : tr("feed.empty")}</p>}
    </section>
  );
}
