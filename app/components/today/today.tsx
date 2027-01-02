"use client";
import { ChartNoAxesColumn, Check, ChevronRight, FileText, Mail, UserRound, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Draft } from "@/components/drafts/draft";
import { ownerOf, recipient, draftType } from "@/components/drafts/types";
import { AgentButton } from "@/components/common/agent-button";
import { Face } from "@/components/common/face";
import { Bar, Loading, RowsLoading } from "@/components/common/skeleton";
import { Panel } from "@/components/common/panel";
import { TaskCard } from "@/components/plan/task-card";
import { start } from "@/components/plan/plan";
import { Stories, AgentPanel } from "@/components/job/stories";
import { notifyStarted, useAsk } from "@/components/job/ask";
import { Thumb } from "@/components/common/video";
import { Composer } from "@/components/job/composer";
import { PiecePanel } from "@/components/plan/piece";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { AGENTS, person, splitCommand } from "@/lib/agents";
import { writeTask, useAutomatic, useOrg, useJobs } from "@/lib/api";
import { nameOf, videoOf, videosIn } from "@/lib/content";
import { dueText, longDate, humanRequest, whoIsNext, dayInside, shortDay } from "@/lib/phrases";
import { actOf, myDay, type ToReview, type Turn } from "@/lib/today";
import type { AgentId, Draft as Type, Org, Person, Task, Job } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FirstRun } from "./first-run";
import { Review } from "./review";
import { Closing, Answer, askRoutine, useRoutine } from "./routine";
import { dateText, tr, rich, timeText } from "@/lib/i18n";

const row = "relative -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-4 rounded-2xl px-3 py-3";

/** A row that can be tapped anywhere. `to` is where it goes: something in the panel, or another screen. */
function Row({ face, icon, title, below, right, to, children }: { face?: Person; /** What it is, when that says more than who made it. */ icon?: React.ReactNode; title: string; below?: React.ReactNode; right?: React.ReactNode; to: string; children?: React.ReactNode }) {
  return (
    <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -24 }} className={cn(row, "transition-colors hover:bg-muted")}>
      <Link href={to} replace={to.startsWith("/?")} scroll={!to.startsWith("/?")} className="whole-row flex min-w-0 flex-1 items-center gap-4">
        {icon ?? <Face id={face!} px={44} />}
        <span className="min-w-0 flex-1"><span className="line-clamp-2 font-medium">{title}</span>{below && <span className="line-clamp-2 text-sm text-muted-foreground">{below}</span>}</span>
        {right}
      </Link>
      {children && <div className="relative z-10 shrink-0">{children}</div>}
    </motion.div>
  );
}

const Kind = ({ of: I }: { of: LucideIcon }) => <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted"><I className="size-5" strokeWidth={1.75} /></span>;
/** When, on the right: in red if its day has passed. */
const When = ({ date, today, text }: { date: string; today: string; text?: string }) => (date || text ? <span className={cn("max-w-[38%] shrink-0 text-right text-sm", date && date < today ? "font-medium text-brand-text" : "text-muted-foreground")}>{text ?? (date < today ? dueText(date, today) : shortDay(date))}</span> : null);

/** A task of yours: the circle marks it done, the text opens it. */
function Mine({ t, today, next }: { t: Task; today: string; next?: Task }) {
  const ask = useAsk();
  const { command, rest } = splitCommand(t.brief);
  const later = t.start > today;
  const mark = (status: "done" | "todo") => writeTask({ action: "set", id: t.id, data: { status } });
  const markDone = () => mark("done").then((r) => toast(tr("common.done"), { description: whoIsNext(r.next) ?? t.title, action: { label: tr("common.undo"), onClick: () => void mark("todo").catch((e: Error) => toast.error(e.message)) } }), (e: Error) => toast.error(e.message));
  return (
    <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -24 }} className={cn(row, "transition-colors hover:bg-muted")}>
      <button type="button" aria-label={tr("today.markDone", { title: t.title })} title={tr("task.iDidIt")} onClick={() => void markDone()} className="group/c relative z-10 grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="grid size-6 place-items-center rounded-full border-2 border-foreground/25 text-transparent transition-colors group-hover/c:border-foreground group-hover/c:text-foreground group-active/c:bg-foreground group-active/c:text-background"><Check className="size-3.5" strokeWidth={3} /></span>
      </button>
      <Link href={`/?task=${t.id}`} replace scroll={false} className="whole-row min-w-0 flex-1">
        <span className="line-clamp-2 font-medium">{t.title}</span>
        {next && <span className="line-clamp-2 text-sm text-muted-foreground">{tr("today.waits", { name: person(next.assignee).name })}</span>}
      </Link>
      <When date={later ? t.start : t.due} today={today} />
      {command && <AgentButton who={command.agent} className="z-10 max-sm:hidden" onClick={() => ask({ command: command.id, text: rest })}>{tr("today.withHelp")}</AgentButton>}
    </motion.div>
  );
}

/** Whether they work on their own and what they will do next. */
function OnTheirOwn() {
  const { data: a } = useAutomatic();
  if (!a) return null;
  const next = a.routines.filter((r) => r.next).sort((x, y) => x.next! - y.next!)[0];
  return <p className="pt-2 text-sm text-muted-foreground">{a.active ? <>{a.used >= a.cap ? tr("today.capReached", { n: a.cap }) : tr("today.alone")}{a.used < a.cap && next && ` ${tr("today.upNext", { what: next.name.toLowerCase(), day: dayInside(next.next!), time: timeText(next.clock) })}`}</> : tr("today.onlyAsked")} <Link href="/team?view=automatic" className="font-medium text-foreground outline-none hover:underline focus-visible:underline">{a.active ? tr("today.schedules") : tr("today.letThem")}</Link></p>;
}

const More = (p: React.ComponentProps<"button">) => <button type="button" {...p} className="touch-target relative block py-2.5 text-muted-foreground outline-none hover:text-foreground focus-visible:underline" />;

function Section({ title, account, button, children }: { title: string; account?: number; button?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-1 flex min-h-9 items-center justify-between gap-4"><h2 className="text-lg font-semibold tracking-tight">{title}{Boolean(account) && <span className="ml-2 font-normal text-muted-foreground tabular-nums">{account}</span>}</h2>{button}</div>
      {children}
    </section>
  );
}

/** What a text is and where it goes: “Email to info@customer.com”. */
const what = (b: Type) => (recipient(b) ? tr("draft.for", { type: draftType(b), who: recipient(b) }) : draftType(b));
const key = (r: ToReview) => (r.draft ? `/?draft=${encodeURIComponent(r.draft.file)}` : r.job ? `/?job=${r.job.id}` : `/?task=${r.task!.id}`);

/** One line of what is up to you. It starts with what you have to do, and below is the name Coordination uses too. */
function TurnRow({ x, o }: { x: Turn; o: Org }) {
  if (x.task) return <Mine t={x.task} today={o.today} next={o.tasks.find((y) => y.assignee !== "owner" && y.status === "todo" && y.depends_on.split(",").includes(x.task!.id))} />;
  const r = x.review, b = r?.draft, due = x.item?.date ?? "";
  if (x.piece) return <Row icon={<Kind of={ChartNoAxesColumn} />} title={tr("turn.tell")} below={x.piece.hook} right={<When date={due} today={o.today} />} to={`/?piece=${x.piece.id}`} />;
  if (b) {
    const piece = o.content.find((p) => p.id === b.header.piece), video = videoOf(b, o.files), post = b.header.type === "post";
    const who = x.customer?.company || recipient(b), where = piece?.channel || recipient(b), type = draftType(b).toLowerCase();
    const title = post ? (piece?.format === "video" ? (where ? tr("turn.videoOn", { where }) : tr("turn.video")) : where ? tr("turn.postOn", { where }) : tr("turn.post")) : who ? tr("turn.sendTo", { type, who }) : tr("turn.send", { type });
    const wrong = b.warnings?.length ? tr("today.missing") : post && piece?.format === "video" && !video ? tr("piece.says.no_video") : "";
    return <Row icon={video ? <Thumb path={video} /> : <Kind of={post ? FileText : Mail} />} title={title} below={<>{wrong && <span className="font-medium text-notice">{wrong}{wrong.endsWith(".") ? " " : ". "}</span>}{[x.item?.title || nameOf(b, o.content) || r.task?.title, b.newer && tr("today.newer")].filter(Boolean).join(". ")}</>} right={<When date={due} today={o.today} />} to={key(r)} />;
  }
  if (r) {
    const id = r.task?.assignee ?? r.job!.agent, name = person(id).name, video = videosIn(r.job?.files, o.files)[0], failed = r.job?.status === "failed";
    return <Row face={id} icon={video && !failed ? <Thumb path={video} /> : undefined} title={failed ? tr("review.failed", { name }) : tr(video ? "turn.watch" : "turn.read", { name })} below={r.task?.title ?? humanRequest(r.job!.request)} to={key(r)} />;
  }
  return <Row icon={<Kind of={UserRound} />} title={x.item!.title} below={x.customer!.company} right={<When date={due} today={o.today} />} to={`/customers?customer=${encodeURIComponent(x.customer!.company)}`} />;
}
const turnKey = (x: Turn) => (x.review ? key(x.review) : x.task ? `task-${x.task.id}` : x.piece ? `piece-${x.piece.id}` : `customer-${x.customer!.id}`);

const frame = "mx-auto max-w-[660px] px-4 pt-6 lg:pt-9";

const DayLoading = () => (
  <Loading className="mt-8">
    <span className="mb-1 flex h-9 items-center"><Bar className="h-4 w-28" /></span>
    <RowsLoading />
  </Loading>
);

/** While the page opens: the box already has its place. */
export const TodayLoading = () => <div className={frame}><div className="h-9" /><div className="mt-4 h-[58px] rounded-3xl border" /><div className="h-12" /><DayLoading /></div>;

/** The date and the box do not wait for the data: you can type from the first moment. */
export function Today() {
  const { data: o, error } = useOrg();
  const { data: jobs } = useJobs();
  const router = useRouter();
  const advice = useRoutine("today");
  return (
    <div className={frame}>
      <header className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="text-2xl font-semibold tracking-tight">{o && longDate(o.today)}</h1>
        {o && !advice && <AgentButton who="coordinator" onClick={() => void askRoutine("/today")}>{tr("today.whereToStart")}</AgentButton>}
      </header>
      <div className="mt-4"><Composer compact hint={tr("today.whatGoal")} onSubmitted={(id, who) => notifyStarted(who, () => router.push(`/t/${id}`))} /></div>
      {o && jobs ? <Day o={o} jobs={jobs} advice={advice} /> : error ? <p role="alert" className="py-24 text-center text-muted-foreground">{error.message}</p> : <DayLoading />}
    </div>
  );
}

const ACTS = ["send", "publish", "do"] as const;
/** What is for today comes whole up to here; the rest, one tap away. */
const SHOWN = 8;

/** The whole day, in the order it is worked: do your part, put the team to work and wrap up. None of it spends until you tap a button with a face. */
function Day({ o, jobs, advice }: { o: Org; jobs: Job[]; advice?: Job }) {
  const router = useRouter();
  const p = useSearchParams();
  const [act, setAct] = useState<(typeof ACTS)[number]>();
  const [all, setAll] = useState(false);
  const [later, setLater] = useState(false);

  const d = myDay(o, jobs);
  const leave = () => router.replace("/", { scroll: false });
  const agents = d.lists.map((t) => t.assignee as AgentId);
  const now = d.turn.filter((x) => x.now), ofAct = (x: Turn) => !act || actOf(x) === act, nowShown = now.filter(ofAct), laterShown = d.turn.filter((x) => !x.now && ofAct(x));
  const acts = ACTS.filter((a) => d.turn.some((x) => actOf(x) === a));
  // With little for today, before the start day or looking for one kind of thing, what comes next is in sight.
  const openLater = later || Boolean(act || o.startsOn) || now.length < 3, visible = all ? nowShown : nowShown.slice(0, SHOWN);
  const upToDate = ![now, d.lists, d.failedOnes, d.runningJobs].some((l) => l.length);

  // What is open in the side panel.
  const file = p.get("draft"), sent = o.sent.find((b) => b.file === file), draft = o.drafts.find((b) => b.file === file) ?? sent;
  const job = jobs.find((t) => t.id === p.get("job"));
  const task = o.tasks.find((t) => t.id === p.get("task"));
  const piece = o.content.find((x) => x.id === p.get("piece"));
  const showSent = p.get("view") === "sent";
  const who = p.get("agent") === "all" ? "all" : AGENTS.find((a) => a.id === p.get("agent"))?.id;

  return (
    <>
      <div className="mt-8 space-y-10">
        <FirstRun org={o} />
        {advice && <Answer job={advice} />}
        {o.startsOn && <p className="text-lg text-muted-foreground">{tr("today.startsOn", { day: dateText(o.startsOn, { weekday: "long", day: "numeric", month: "long" }) })}</p>}
        {upToDate && !o.startsOn && o.introduced && <p className="text-lg text-muted-foreground">{tr("today.upToDate")}</p>}

        {(d.turn.length > 0 || o.sent.length > 0) && (
          <Section title={tr("today.yourTurn")} account={now.length} button={o.sent.length > 0 && <Link href="/?view=sent" replace scroll={false} className="touch-target relative text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:underline">{tr("today.seeSent")}</Link>}>
            {acts.length > 1 && (
              <div role="group" aria-label={tr("today.yourTurn")} className="no-scrollbar -mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 py-1">
                {[undefined, ...acts].map((a) => <Button key={a ?? "all"} variant={a === act ? "default" : "outline"} aria-pressed={a === act} onClick={() => setAct(a)} className={cn("touch-target relative h-9 rounded-full px-4", a === act && "bg-foreground text-background hover:bg-foreground")}>{a ? tr(`turn.acts.${a}`) : tr("turn.acts.all")}</Button>)}
              </div>
            )}
            {!nowShown.length && !laterShown.length && <p className="py-2 text-muted-foreground">{tr("today.nothing")}</p>}
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((x) => <TurnRow key={turnKey(x)} x={x} o={o} />)}
            </AnimatePresence>
            {visible.length < nowShown.length && <More onClick={() => setAll(true)}>{tr("common.showMore", { n: nowShown.length - visible.length })}</More>}
            {laterShown.length > 0 && !openLater && <More onClick={() => setLater(true)}>{tr("today.later", { n: laterShown.length })}</More>}
            {openLater && laterShown.length > 0 && <>{nowShown.length > 0 && <h3 className="mt-5 mb-1 text-muted-foreground">{tr("today.laterTitle")}</h3>}<AnimatePresence initial={false} mode="popLayout">{laterShown.map((x) => <TurnRow key={turnKey(x)} x={x} o={o} />)}</AnimatePresence></>}
          </Section>
        )}

        <Section title={tr("team.yours")} button={d.lists.length > 0 && <AgentButton who={agents} onClick={() => void start(d.lists.map((t) => t.id))}>{tr("today.startAll", { n: d.lists.length })}</AgentButton>}>
          <div className="my-2"><Stories /></div>
          <AnimatePresence initial={false} mode="popLayout">
            {d.failedOnes.map((t) => <Row key={t.id} face={t.assignee} title={t.title} below={<span className="text-brand-text">{jobs.find((x) => x.id === t.job)?.status === "stopped" ? tr("job.youStoppedShort") : tr("common.couldNotFinish")}</span>} to={`/?task=${t.id}`}><AgentButton who={t.assignee as AgentId} onClick={() => void start([t.id])}>{tr("common.retry")}</AgentButton></Row>)}
          </AnimatePresence>
          {d.runningJobs.length > 0 ? <Link href="/plan?view=team" className="touch-target relative flex w-fit items-center gap-1 py-2 font-medium outline-none hover:underline focus-visible:underline">{tr("today.working", { n: d.runningJobs.length })}<ChevronRight className="size-4" /></Link>
            : !d.lists.length && !d.failedOnes.length && <p className="py-2 text-muted-foreground">{tr("today.nobody")}{d.next && <> {rich("today.nextIs", { day: dayInside(d.next.start), title: d.next.title, go: (x) => <Link href={`/?task=${d.next!.id}`} replace scroll={false} className="font-medium text-foreground outline-none hover:underline focus-visible:underline">{x}</Link> })}</>}</p>}
          <OnTheirOwn />
        </Section>

        <Section title={tr("today.whatHappened")}><Closing /></Section>
      </div>

      <Panel isOpen={Boolean(draft || job || task || piece || showSent || who)} onClose={leave} contentKey={["draft", "job", "task", "piece", "view", "agent"].map((k) => p.get(k)).join()}>
          {draft ? <Draft key={`${draft.file}${draft.date}`} draft={draft} sent={draft === sent} from={d.review.find((r) => r.draft === draft)} onLeave={leave} />
            : job ? <Review key={job.id} job={job} task={o.tasks.find((t) => t.job === job.id)} onLeave={leave} />
              : task ? <TaskCard key={task.id} task={task} allTasks={o.tasks} today={o.today} onLeave={leave} />
                : piece ? <PiecePanel key={piece.id} p={piece} org={o} onLeave={leave} />
                : who ? <AgentPanel key={who} id={who} /> : showSent && (
                  <>
                    <SheetTitle className="mb-4 pr-10 text-lg font-semibold">{tr("today.alreadySent")}</SheetTitle>
                    {o.sent.map((b) => <Row key={b.file} face={ownerOf(b)} title={nameOf(b, o.content) || tr("common.untitled")} below={what(b)} to={`/?draft=${encodeURIComponent(b.file)}`} />)}
                  </>
                )}
      </Panel>
    </>
  );
}
