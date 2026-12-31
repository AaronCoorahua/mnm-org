"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ModelPicker } from "@/components/agent/model-picker";
import { Face } from "@/components/common/face";
import { Bar, Loading, RowsLoading } from "@/components/common/skeleton";
import { useViewer } from "@/components/common/viewer";
import { AgentButton } from "@/components/common/agent-button";
import { LanguageMenu } from "@/components/shell/language-menu";
import { Tabs } from "@/components/common/tabs";
import { Feed } from "@/components/job/feed";
import { useAsk } from "@/components/job/ask";
import { Button } from "@/components/ui/button";
import { AGREEMENTS, person, PEOPLE } from "@/lib/agents";
import { useOrg, useHandovers, useJobs } from "@/lib/api";
import { shortDay, shortDayInside, clock, daysAway } from "@/lib/phrases";
import { column } from "@/lib/plan";
import type { AgentId, Handover, Person } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Automatic } from "./automatic";
import { PLACE, MapView } from "./map-view";
import { Providers } from "./providers";
import { Project } from "./project";
import { Spending } from "./usage";
import { tr } from "@/lib/i18n";

const when = (t: number) => (daysAway(t) === 0 ? clock(t) : shortDayInside(t));

function Handoff({ p, since }: { p: Handover; since?: Person }) {
  const { open, locate } = useViewer();
  const { data } = useOrg();
  const router = useRouter();
  const subject = [...(data?.drafts ?? []), ...(data?.sent ?? [])].find((b) => p.path?.endsWith(`/${b.file}`))?.header.subject;
  const go = () => (p.path && locate(p.path) ? open(p.path) : router.push(p.task ? `/plan?task=${p.task}` : `/t/${p.job}`));
  const otherSide = since ? (p.from === since ? p.to : p.from) : undefined;
  return (
    <button type="button" onClick={go} className="-mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
      {otherSide ? <Face id={otherSide} px={32} /> : <span className="flex shrink-0 -space-x-2"><Face id={p.from} px={32} /><Face id={p.to} px={32} className="rounded-full ring-2 ring-background" /></span>}
      <span className="min-w-0 flex-1"><span className="line-clamp-2 text-sm font-medium">{subject || p.what}</span><span className="block truncate text-sm text-muted-foreground">{otherSide ? tr("job.at", { day: person(otherSide).name, time: when(p.t) }) : tr(p.from === "owner" ? "team.fromYou" : p.to === "owner" ? "team.toYou" : "team.fromTo", { from: person(p.from).name, to: person(p.to).name, when: when(p.t) })}</span></span>
    </button>
  );
}

/** What reaches them or what they hand over. If nothing has happened yet, it tells what was agreed. */
function Side({ title, id, handovers, direction }: { title: string; id: Person; handovers: Handover[]; direction: "from" | "to" }) {
  const own = handovers.filter((p) => p[direction] === id);
  const otherSide = direction === "from" ? "to" : "from";
  const unused = AGREEMENTS.filter((x) => x[direction] === id && !own.some((p) => p[otherSide] === x[otherSide]));
  if (!own.length && !unused.length) return null;
  return (
    <section>
      <h3 className="mb-1 font-semibold">{title}</h3>
      {own.slice(0, 5).map((p) => <Handoff key={`${p.from}${p.to}${p.what}${p.t}`} p={p} since={id} />)}
      {unused.map((x) => <p key={x.what} className="flex items-center gap-3 py-2.5 text-sm text-muted-foreground"><Face id={x[otherSide]} px={32} className="opacity-60" /><span>{x.what}<span className="block">{x[otherSide] === "owner" ? tr("team.withYou") : tr("team.with", { name: person(x[otherSide]).name })}</span></span></p>)}
    </section>
  );
}

const MapLoading = () => (
  <Loading className="pt-6 lg:flex lg:gap-5 lg:pt-12">
    <span className="relative mx-auto block aspect-[4/5] w-full max-w-[860px] sm:aspect-[1000/760] lg:max-w-[clamp(480px,calc((100dvh-250px)*1.31),860px)]">{PEOPLE.map((p) => <span key={p} className="absolute size-14 -translate-x-1/2 -translate-y-9 rounded-full bg-muted sm:size-[72px] sm:-translate-y-10" style={{ left: `${PLACE[p][0]}%`, top: `${PLACE[p][1]}%` }} />)}</span>
    <span className="mt-8 block lg:-mt-4 lg:w-[364px] lg:shrink-0 lg:px-3"><Bar className="mb-4 w-40" /><RowsLoading rows={6} face={32} /></span>
  </Loading>
);

function Mapped() {
  const { data, error } = useOrg();
  const { data: jobs } = useJobs();
  const { data: handovers = [] } = useHandovers();
  const router = useRouter();
  const ask = useAsk();
  const request = useSearchParams().get("who") as Person | null;
  const chosen = request && PEOPLE.includes(request) ? request : undefined;
  const choose = (p?: Person) => router.replace(p ? `/team?who=${p}` : "/team", { scroll: false });
  if (!data) return error ? <p role="alert" className="py-24 text-center text-muted-foreground">{error.message}</p> : <MapLoading />;

  const running = jobs?.filter((t) => t.status === "running") ?? [];
  const working = new Set<Person>(running.flatMap((t) => t.team));
  const openTasks = (p: Person) => data.tasks.filter((t) => t.assignee === p && column(t, jobs) !== "done").sort((a, b) => a.start.localeCompare(b.start));
  const status = (p: Person) => {
    const now = running.find((t) => (t.team as Person[]).includes(p));
    if (now) return now.agent === p && now.now ? now.now : tr("team.working");
    const [next] = openTasks(p);
    if (p === "owner" && data.drafts.length) return tr("team.toReview", { n: data.drafts.length });
    return next ? (next.start <= data.today ? tr("team.upNow", { title: next.title }) : `${shortDay(next.start)}: ${next.title}`) : tr("team.free");
  };
  const ownLessons = chosen ? openTasks(chosen) : [];

  return (
    <div className="-mx-4 overflow-x-clip px-4 pt-6 lg:mx-0 lg:flex lg:min-h-0 lg:flex-1 lg:gap-5 lg:px-0 lg:pt-0">
      <div className="min-w-0 flex-1 lg:overflow-y-auto lg:px-5 lg:pt-12 lg:pb-6">
        <MapView handovers={handovers} working={working} status={status} chosen={chosen} choose={choose} />
        {!chosen && <p className="mt-10 text-center text-sm text-balance text-muted-foreground">{tr("team.tapSomeone")}</p>}
      </div>
      {/* On a wide screen it scrolls on its own and the map stays still; choosing someone else starts from the top. */}
      <aside className="mt-8 lg:mt-0 lg:flex lg:w-[364px] lg:shrink-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={chosen ?? "all"} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="space-y-7 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:px-3 lg:pt-6 lg:pb-10">
            {chosen ? (
              <>
                <div className="flex items-center gap-4"><Face id={chosen} px={60} /><div><h2 className="text-lg font-semibold">{person(chosen).name}</h2><p className="text-muted-foreground">{person(chosen).phrase}</p>{chosen !== "owner" && <ModelPicker id={chosen} />}</div></div>
                {chosen !== "owner" && <div className="flex gap-1"><AgentButton who={chosen as AgentId} onClick={() => ask({ agent: chosen as AgentId })}>{tr("team.ask")}</AgentButton><Button size="lg" variant="ghost" className="rounded-full" nativeButton={false} render={<Link href={`/agent/${chosen}`} />}>{tr("team.seeProfile")}</Button></div>}
                {ownLessons.length > 0 && <section><h3 className="mb-1 font-semibold">{chosen === "owner" ? tr("team.yourTurn") : tr("team.itsTurn")}</h3>{ownLessons.slice(0, 5).map((t) => <Link key={t.id} href={`/plan?task=${t.id}`} className="-mx-3 flex items-baseline gap-3 rounded-xl px-3 py-3 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><span className="flex-1 font-medium">{t.title}</span><span className={t.due < data.today ? "font-medium text-brand-text" : "text-muted-foreground"}>{shortDay(t.start)}</span></Link>)}</section>}
                <Side title={chosen === "owner" ? tr("team.youGet") : tr("team.receives")} id={chosen} handovers={handovers} direction="to" />
                <Side title={chosen === "owner" ? tr("team.youAsk") : tr("team.handsOver")} id={chosen} handovers={handovers} direction="from" />
              </>
            ) : (
              <section>
                <h2 className="mb-2 font-semibold">{tr("team.lastHandovers")}</h2>
                {handovers.length ? handovers.slice(0, 9).map((p) => <Handoff key={`${p.from}${p.to}${p.what}${p.t}`} p={p} />) : <p className="text-muted-foreground">{tr("team.noHandovers")}</p>}
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </aside>
    </div>
  );
}

export const TeamLoading = () => <div className="px-4 pt-6 lg:px-8 lg:pt-9"><Loading className="flex h-[45px] items-center gap-6 border-b"><Bar className="w-28" /><Bar className="w-20" /><Bar className="w-16" /><Bar className="w-10" /></Loading></div>;

/** The team: how they split the work and everything they have done. */
export function Team() {
  const router = useRouter();
  const requested = useSearchParams().get("view");
  const view = requested === "history" || requested === "automatic" || requested === "project" || requested === "providers" || requested === "usage" ? requested : "map";
  return (
    <div className={cn("px-4 pt-6 lg:px-8 lg:pt-9", view === "map" && "lg:-mb-10 lg:flex lg:h-dvh lg:flex-col")}>
      <h1 className="sr-only">{tr("nav.team")}</h1>
      <Tabs id="team" current={view} onChange={(v) => router.replace(v === "map" ? "/team" : `/team?view=${v}`, { scroll: false })} options={[{ id: "map", text: tr("team.whoDoesWhat") }, { id: "automatic", text: tr("team.automatic") }, { id: "project", text: tr("team.project") }, { id: "providers", text: tr("team.providers") }, { id: "history", text: tr("history.title") }, { id: "usage", text: tr("team.usage") }]} className="no-scrollbar overflow-x-auto overflow-y-hidden border-b" />
      {view === "history" ? <div className="mx-auto max-w-[660px] pt-4"><Feed /></div> : view === "automatic" ? <Automatic /> : view === "project" ? <Project /> : view === "providers" ? <Providers /> : view === "usage" ? <Spending /> : <Mapped />}
      {/* The side menu has this on a wide screen. */}
      <LanguageMenu className="mt-8 flex h-11 items-center gap-3 rounded-xl text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden">{tr("nav.language")}</LanguageMenu>
    </div>
  );
}
