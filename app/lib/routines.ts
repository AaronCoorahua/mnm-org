import { CLOSED } from "./customers.ts";
import { listText, tr, weekdays, type Key } from "./i18n.ts";
import type { AgentId, Org } from "./types";

export type Schedule = { enabled: boolean; days: number[]; clock: string };
export type Routine = Schedule & {
  id: string; agent: AgentId; readonly name: string; readonly what: string; request: string;
  /** Waits until no other is running: it sums up what the rest left. */ atEnd?: boolean;
  /** Why it is not worth running today, or nothing if it is. Checked before launching Claude, so skipping it costs nothing. */ notNeeded?: (o: Org, toReview: number) => string | undefined;
};
export type Settings = { active: boolean; since: number; cap: number; routines: Record<string, Partial<Schedule> & { since?: number }> };
export type LastRun = { when: number; job?: string; skipped?: string };
/** What the person sees of each one. */
export type RoutineView = Omit<Routine, "skip" | "atEnd" | "request"> & { lastRun?: LastRun; next?: number };
export type Automatic = { /** Nobody starts on their own until then, and why. */ hold?: { until: number; why: string }; active: boolean; cap: number; used: number; /** Windows only. */ withWindows?: boolean; routines: RoutineView[] };

const WORKDAYS = [1, 2, 3, 4, 5];
/** With this many things waiting for you, nobody proposes more. */
const A_LOT = 10;
const names = (text: string, company: string) => text.toLowerCase().includes(company.toLowerCase());

/** Customers who are due something today that nobody has prepared yet. */
export const unattended = (o: Org) => o.customers.filter((a) => a.next_date && a.next_date <= o.today && !CLOSED.includes(a.stage)
  && !o.drafts.some((b) => names(b.header.company ?? "", a.company)) && !o.tasks.some((t) => t.status !== "done" && names(`${t.title} ${t.brief}`, a.company)));

/** One change alone may be a habit or chance: wait until there are three, or until the oldest is three days old. */
export function nothingToLearn(dates: string[], today: string): string | undefined {
  if (!dates.length) return tr("routines.nothingNew");
  const days = (Date.parse(today) - Date.parse([...dates].sort()[0])) / 86_400_000;
  return dates.length >= 3 || days >= 3 ? undefined : tr("routines.littleToLearn");
}

const routine = (id: string, agent: AgentId, r: Omit<Routine, "id" | "agent" | "name" | "what">): Routine => ({ id, agent, ...r, get name() { return tr(`routines.${id}.name` as Key); }, get what() { return tr(`routines.${id}.what` as Key); } });
/** 1 is Monday and 7 Sunday. Days and time are changed in the app; the rest, here. */
export const ROUTINES: Routine[] = [
  routine("week", "coordinator", { request: "/week", enabled: true, days: [1], clock: "07:00" }),
  routine("check-in", "coordinator", { request: "/check-in", enabled: true, days: [2, 3, 4, 5], clock: "07:10", notNeeded: (o, n) => { const due = o.tasks.filter((t) => t.assignee !== "owner" && t.status === "todo" && t.start <= o.today).length; return n >= A_LOT ? tr("routines.reviewFirst", { n }) : due >= 3 ? tr("routines.enoughTasks", { n: due }) : undefined; } }),
  routine("learn", "coordinator", { request: "/learn", enabled: true, days: WORKDAYS, clock: "07:05", notNeeded: (o) => nothingToLearn(o.toLearn ?? [], o.today) }),
  routine("radar", "growth", { request: "/radar", enabled: true, days: WORKDAYS, clock: "07:15", notNeeded: (_, n) => (n < A_LOT ? undefined : tr("routines.reviewFirst", { n })) }),
  routine("follow-up", "sales", { request: "/follow-up", enabled: true, days: WORKDAYS, clock: "07:20", notNeeded: (o) => (unattended(o).length ? undefined : tr("routines.noCustomer")) }),
  routine("prospect", "sales", { request: "/prospect 8", enabled: true, days: [3], clock: "07:30", notNeeded: (o) => { const n = o.customers.filter((a) => a.stage === "to_research" || a.stage === "to_contact").length; return n < 16 ? undefined : tr("routines.enoughCustomers", { n }); } }),
  routine("competitors", "growth", { request: "/competitors", enabled: true, days: [4], clock: "07:30" }),
  routine("calendar", "growth", { request: "/calendar", enabled: true, days: [5], clock: "07:40" }),
  routine("outreach", "sales", { request: "/outreach", enabled: true, days: [5], clock: "07:50" }),
  routine("today", "coordinator", { request: "/today", enabled: false, days: WORKDAYS, clock: "08:00", atEnd: true }),
];

/** A job that started on its own does not go past this: if it gets stuck, it does not burn the whole morning. */
export const MAX_MINUTES = 25;

const DAY = 86_400_000;
const atTime = (d: Date, clock: string) => { const [h, m] = clock.split(":").map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime(); };
const week = (d: Date) => d.getDay() || 7;

/** Is it due? A daily one only counts that day; a weekly one missed with the computer off is caught up on opening. */
export function isDue(r: Schedule, lastRun: number, now: Date): boolean {
  if (!r.enabled) return false;
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getTime() - i * DAY), t = atTime(d, r.clock);
    if (!r.days.includes(week(d)) || t > now.getTime()) continue;
    return lastRun < t && (i === 0 || r.days.length <= 2);
  }
  return false;
}

/** When it runs next. */
export function nextRun(r: Schedule, now: Date): number | undefined {
  if (!r.enabled) return undefined;
  for (let i = 0; i < 8; i++) {
    const d = new Date(now.getTime() + i * DAY), t = atTime(d, r.clock);
    if (r.days.includes(week(d)) && t > now.getTime()) return t;
  }
}

/** [1,2,3,4,5] becomes “Monday to Friday”. */
export function whenItRuns(days: number[]): string {
  const d = [...days].sort((a, b) => a - b).join("");
  if (d === "1234567") return tr("routines.everyDay");
  if (d === "12345") return tr("routines.workdays");
  const names = weekdays("long");
  return d ? tr("routines.onDays", { days: listText([...d].map((x) => names[Number(x) - 1])) }) : tr("routines.noDay");
}
