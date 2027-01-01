"use client";
import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
import { Now } from "@/components/job/post";
import { Composer } from "@/components/job/composer";
import { Pace, PaceLoading } from "@/components/plan/pace";
import { SheetTitle } from "@/components/ui/sheet";
import { AGENTS, person, splitCommand } from "@/lib/agents";
import { writeTask, useAutomatic, useOrg, useJobs } from "@/lib/api";
import { nameOf, pieceLeaves } from "@/lib/content";
import { day, dueText, longDate, humanRequest, whoIsNext, dayInside } from "@/lib/phrases";
import { myDay, type ToReview, type Turn } from "@/lib/today";
import type { AgentId, Draft as Type, Org, Person, Task, Job } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FirstRun } from "./first-run";
import { Review } from "./review";
import { Closing, Answer, askRoutine, useRoutine } from "./routine";
import { dateText, tr, rich, timeText } from "@/lib/i18n";

const row = "relative -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-4 rounded-2xl px-3 py-3";

/** A row that can be tapped anywhere. `to` is where it goes: something in the panel, or another screen. */
function Row({ face, title, below, to, children }: { face: Person; title: string; below?: React.ReactNode; to: string; children?: React.ReactNode }) {
  return (
    <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -24 }} className={cn(row, "transition-colors hover:bg-muted")}>
      <Link href={to} replace={to.startsWith("/?")} scroll={!to.startsWith("/?")} className="whole-row flex min-w-0 flex-1 items-center gap-4">
        <Face id={face} px={44} />
        <span className="min-w-0 flex-1"><span className="line-clamp-2 font-medium">{title}</span>{below && <span className="line-clamp-2 text-sm text-muted-foreground">{below}</span>}</span>
      </Link>
      {children && <div className="relative z-10 shrink-0">{children}</div>}
    </motion.div>
  );
}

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
        <span className={cn("line-clamp-2 font-medium", later && "text-muted-foreground")}>{t.title}</span>
        <span className="line-clamp-2 text-sm text-muted-foreground"><span className={cn(t.due < today && "font-medium text-brand-text")}>{later ? day(t.start) : dueText(t.due, today)}</span>{next && `. ${tr("today.waits", { name: person(next.assignee).name })}`}</span>
      </Link>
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

/** One line of what is up to you. The name is the one Coordination uses too: a customer's next step keeps it when its text is ready. */
function TurnRow({ x, o }: { x: Turn; o: Org }) {
  if (x.task) return <Mine t={x.task} today={o.today} next={o.tasks.find((y) => y.assignee !== "owner" && y.status === "todo" && y.depends_on.split(",").includes(x.task!.id))} />;
  const r = x.review, b = r?.draft, due = x.item?.date ?? "";
  const when = b && pieceLeaves(b, o.content, o.today) || (due && dueText(due, o.today));
  const late = Boolean(due) && due < o.today;
  if (b) {
    const parts = [x.customer?.company, what(b), b.newer ? tr("today.newer") : ""].filter(Boolean).join(". ");
    return <Row face={ownerOf(b)} title={x.item?.title || nameOf(b, o.content) || r.task?.title || tr("common.untitled")} below={<>{Boolean(b.warnings?.length) && <span className="font-medium text-notice">{tr("today.missing")} </span>}{parts}{when && <>. <span className={cn(late && "font-medium text-brand-text")}>{when}</span></>}</>} to={key(r)} />;
  }
  if (r) return <Row face={r.task?.assignee ?? r.job!.agent} title={r.task?.title ?? humanRequest(r.job!.request)} below={r.job?.status === "failed" ? <span className="text-brand-text">{tr("common.couldNotFinish")}</span> : r.job?.reply?.split("\n").filter((l) => !/^\s*(#|\*\*[^*]+\*\*:?\s*$|$)/.test(l))[0]?.replace(/[*#`>|]|^\s*[-\d.]+ /g, "").trim() || tr("today.finishedLook")} to={key(r)} />;
  return <Row face="owner" title={x.item!.title} below={<>{x.customer!.company}. <span className={cn(late && "font-medium text-brand-text")}>{when}</span></>} to={`/customers?customer=${encodeURIComponent(x.customer!.company)}`} />;
}
const turnKey = (x: Turn) => (x.review ? key(x.review) : x.task ? `task-${x.task.id}` : `customer-${x.customer!.id}`);

const frame = "mx-auto max-w-[660px] px-4 pt-6 lg:pt-9";

const DayLoading = () => (
  <Loading className="mt-10">
    <span className="flex h-9 items-center"><Bar className="h-5 w-56" /></span>
    <PaceLoading className="mt-6" />
    <span className="mt-9 mb-1 flex h-9 items-center"><Bar className="h-4 w-28" /></span>
    <RowsLoading />
  </Loading>
);

/** While the page opens: the faces are already the real ones, and the box and the list have their place kept. */
export const TodayLoading = () => <div className={frame}><Stories /><div className="mt-6 h-[58px] rounded-3xl border" /><div className="h-12" /><DayLoading /></div>;

/** The faces and the box do not wait for the data: you can type from the first moment. */
export function Today() {
  const { data: o, error } = useOrg();
  const { data: jobs } = useJobs();
  const router = useRouter();
  return (
    <div className={frame}>
      <Stories />
      <div className="mt-6"><Composer compact hint={tr("today.whatGoal")} onSubmitted={(id, who) => notifyStarted(who, () => router.push(`/t/${id}`))} /></div>
      {o && jobs ? <Day o={o} jobs={jobs} /> : error ? <p role="alert" className="py-24 text-center text-muted-foreground">{error.message}</p> : <DayLoading />}
    </div>
  );
}

/** The whole day, in the order it is worked: do your part, put the team to work and wrap up. None of it spends until you tap a button with a face. */
function Day({ o, jobs }: { o: Org; jobs: Job[] }) {
  const router = useRouter();
  const p = useSearchParams();
  const advice = useRoutine("today");

  const d = myDay(o, jobs);
  const leave = () => router.replace("/", { scroll: false });
  const agents = d.lists.map((t) => t.assignee as AgentId);
  const upToDate = ![d.turn.filter((x) => x.now), d.lists, d.failedOnes, d.runningJobs].some((l) => l.length);

  // What is open in the side panel.
  const file = p.get("draft"), sent = o.sent.find((b) => b.file === file), draft = o.drafts.find((b) => b.file === file) ?? sent;
  const job = jobs.find((t) => t.id === p.get("job"));
  const task = o.tasks.find((t) => t.id === p.get("task"));
  const showSent = p.get("view") === "sent";
  const who = p.get("agent") === "all" ? "all" : AGENTS.find((a) => a.id === p.get("agent"))?.id;

  return (
    <>
      <header className="mt-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="text-2xl font-semibold tracking-tight">{longDate(o.today)}</h1>
        {!advice && <AgentButton who="coordinator" onClick={() => void askRoutine("/today")}>{tr("today.whereToStart")}</AgentButton>}
      </header>
      {o.introduced && <Pace data={o.pace} className="mt-6" />}
      <div className="mt-9 space-y-10">
        <FirstRun org={o} />
        {advice && <Answer job={advice} />}
        {o.startsOn && <p className="text-lg text-muted-foreground">{tr("today.startsOn", { day: dateText(o.startsOn, { weekday: "long", day: "numeric", month: "long" }) })}</p>}
        {upToDate && !o.startsOn && o.introduced && <p className="text-lg text-muted-foreground">{tr("today.upToDate")}</p>}

        {(d.turn.length > 0 || o.sent.length > 0) && (
          <Section title={tr("today.yourTurn")} account={d.turn.filter((x) => x.now).length} button={o.sent.length > 0 && <Link href="/?view=sent" replace scroll={false} className="touch-target relative text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:underline">{tr("today.seeSent")}</Link>}>
            {!d.turn.length && <p className="py-2 text-muted-foreground">{tr("today.nothing")}</p>}
            <AnimatePresence initial={false} mode="popLayout">
              {d.turn.map((x) => <TurnRow key={turnKey(x)} x={x} o={o} />)}
            </AnimatePresence>
          </Section>
        )}

        <Section title={tr("team.yours")} button={d.lists.length > 0 && <AgentButton who={agents} onClick={() => void start(d.lists.map((t) => t.id))}>{tr("today.startAll", { n: d.lists.length })}</AgentButton>}>
          <AnimatePresence initial={false} mode="popLayout">
            {d.runningJobs.map((t) => (
              <motion.div key={t.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={cn(row, "transition-colors hover:bg-muted")}>
                <Face id={t.agent} px={44} spinning />
                <div className="min-w-0 flex-1"><Link href={`/t/${t.id}`} className="whole-row font-medium">{o.tasks.find((x) => x.job === t.id)?.title ?? humanRequest(t.request)}</Link><Now job={t} /></div>
              </motion.div>
            ))}
            {d.failedOnes.map((t) => <Row key={t.id} face={t.assignee} title={t.title} below={<span className="text-brand-text">{jobs.find((x) => x.id === t.job)?.status === "stopped" ? tr("job.youStoppedShort") : tr("common.couldNotFinish")}</span>} to={`/?task=${t.id}`}><AgentButton who={t.assignee as AgentId} onClick={() => void start([t.id])}>{tr("common.retry")}</AgentButton></Row>)}
            {d.lists.map((t) => <Row key={t.id} face={t.assignee} title={t.title} below={`${person(t.assignee).name}. ${tr(t.due < o.today ? "today.late" : "today.ready")}`} to={`/?task=${t.id}`} />)}
          </AnimatePresence>
          {!d.runningJobs.length && !d.lists.length && !d.failedOnes.length && (
            <p className="py-2 text-muted-foreground">{tr("today.nobody")}{d.next && <> {rich("today.nextIs", { day: dayInside(d.next.start), title: d.next.title, go: (x) => <Link href={`/?task=${d.next!.id}`} replace scroll={false} className="font-medium text-foreground outline-none hover:underline focus-visible:underline">{x}</Link> })}</>}</p>
          )}
          <OnTheirOwn />
        </Section>

        <Section title={tr("today.whatHappened")}><Closing /></Section>
      </div>

      <Panel isOpen={Boolean(draft || job || task || showSent || who)} onClose={leave} contentKey={["draft", "job", "task", "view", "agent"].map((k) => p.get(k)).join()}>
          {draft ? <Draft key={`${draft.file}${draft.date}`} draft={draft} sent={draft === sent} from={d.review.find((r) => r.draft === draft)} onLeave={leave} />
            : job ? <Review key={job.id} job={job} task={o.tasks.find((t) => t.job === job.id)} onLeave={leave} />
              : task ? <TaskCard key={task.id} task={task} allTasks={o.tasks} today={o.today} onLeave={leave} />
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
