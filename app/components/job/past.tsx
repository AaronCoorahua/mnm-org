"use client";
import { ChevronDown, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { Face } from "@/components/common/face";
import { Loading, RowsLoading } from "@/components/common/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AGENTS, agent } from "@/lib/agents";
import { usePast } from "@/lib/api";
import { clock, day } from "@/lib/phrases";
import type { AgentId, Past } from "@/lib/types";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

function Row({ t, current }: { t: Past; current: boolean }) {
  const pending = !t.seen && t.status !== "running";
  const how = t.status === "running" ? tr("team.isWorking") : t.status === "failed" ? tr("job.didNotFinish") : !t.fromApp ? tr("history.outside") : clock(t.start);
  return (
    <Link href={`/t/${t.id}`} aria-current={current ? "page" : undefined} className={cn("flex items-center gap-3 rounded-xl px-2.5 py-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", current && "bg-muted")}>
      <Face id={t.agent} px={32} spinning={t.status === "running"} />
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate", pending && "font-semibold")}>{t.title}</span>
        <span className={cn("block truncate text-sm", t.status === "failed" ? "text-brand-text" : "text-muted-foreground")}>{agent(t.agent).name}, {how}</span>
      </span>
    </Link>
  );
}

/** Everything that has been asked, latest first, always at the side of the one being read. On a phone, the list is its own screen. */
export function PastLayout({ children }: { children: React.ReactNode }) {
  const here = usePathname(), onList = here === "/history";
  const [q, setQ] = useState("");
  const [who, setWho] = useState<AgentId>();
  const { data, error } = usePast(useDeferredValue(q).trim());
  const list = data?.filter((t) => !who || t.team.includes(who));
  return (
    <div className="lg:grid lg:grid-cols-[340px_minmax(0,1fr)]">
      <aside aria-label={tr("nav.history")} className={cn("px-4 pt-6 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r lg:px-3 lg:pb-6", !onList && "max-lg:hidden")}>
        <div className="flex items-center justify-between px-2.5">
          <h1 className="text-lg font-semibold">{tr("nav.history")}</h1>
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={tr("common.changeWho", { who: who ? agent(who).name : tr("common.everyone") })} className="touch-target relative flex h-9 items-center gap-1.5 rounded-lg px-1 text-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{who ? agent(who).name : tr("common.all")}<ChevronDown className="size-4 text-muted-foreground" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-xl">
              <DropdownMenuItem onClick={() => setWho(undefined)}>{tr("common.all")}</DropdownMenuItem>
              {AGENTS.map((a) => <DropdownMenuItem key={a.id} onClick={() => setWho(a.id)}><Face id={a.id} px={22} />{a.name}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <label className="my-3 flex h-10 items-center gap-2.5 rounded-full bg-muted px-4 focus-within:ring-2 focus-within:ring-ring"><Search className="size-4 shrink-0 text-muted-foreground" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("common.search")} aria-label={tr("feed.searchHint")} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" /></label>
        {error && !data ? <p role="alert" className="py-14 text-center text-muted-foreground">{error.message}</p>
          : !list ? <Loading><RowsLoading rows={8} face={32} /></Loading>
            : !list.length ? <p className="px-2.5 py-14 text-center text-muted-foreground">{q.trim() ? tr("feed.nothingWith", { q: q.trim() }) : who ? tr("feed.nothingYet", { name: agent(who).name }) : tr("feed.empty")}</p>
              : list.map((t, i) => {
                const d = day(t.start);
                return <div key={t.id}>{(!i || d !== day(list[i - 1].start)) && <p className="px-2.5 pt-4 pb-1 text-sm font-medium text-muted-foreground">{d}</p>}<Row t={t} current={here === `/t/${t.id}`} /></div>;
              })}
      </aside>
      <div className={cn("min-w-0", onList && "max-lg:hidden")}>{children}</div>
    </div>
  );
}
