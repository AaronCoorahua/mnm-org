import { person, splitCommand } from "./agents.ts";
import { isEngine, engine } from "./engines.ts";
import { capitalize, dateText, hasText, numberText, tr, timeText, type Key } from "./i18n.ts";
import type { Step, Task } from "./types";

/** 165000 becomes “2 min 45 s”. */
export function duration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m} min${s % 60 && m < 10 ? ` ${s % 60} s` : ""}` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function clock(at: number, now = Date.now()): string {
  const n = Math.floor((now - at) / 60_000);
  return n < 1 ? tr("time.now") : n < 60 ? tr("time.minutesAgo", { n }) : timeText(at);
}

/** “Monday, December 28”. */
export const longDate = (f: Date | string) => capitalize(dateText(f, { weekday: "long", day: "numeric", month: "long" }));

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
/** 0 is today, -1 yesterday, 1 tomorrow. Takes an instant or a date like “2026-12-28”. */
export function daysAway(at: number | string, now = Date.now()): number {
  return Math.round((midnight(typeof at === "string" ? new Date(`${at}T00:00:00`) : new Date(at)) - midnight(new Date(now))) / 86_400_000);
}
const near = (n: number) => (n === 0 ? tr("time.today") : n === -1 ? tr("time.yesterday") : n === 1 ? tr("time.tomorrow") : undefined);
/** Today, Yesterday, Tomorrow or “Monday, December 21”. */
export function day(at: number | string, now = Date.now()): string {
  const n = daysAway(at, now);
  return Number.isNaN(n) ? "" : near(n) ?? longDate(typeof at === "string" ? at : new Date(at));
}
/** Like `day`, for the middle of a sentence: “today”, “Monday, December 21”. */
export const dayInside = (at: number | string, now = Date.now()) => { const n = daysAway(at, now); return near(n)?.toLowerCase() ?? dateText(at, { weekday: "long", day: "numeric", month: "long" }); };

/** Like `dayInside`, with its preposition: “starts tomorrow”, “starts on Monday, December 21”. */
export const onDay = (at: number | string, now = Date.now()) => near(daysAway(at, now))?.toLowerCase() ?? tr("time.on", { day: dayInside(at, now) });

/** Like `day`, for a tight spot: “Tomorrow”, “Dec 29”. */
export function shortDay(at: number | string, now = Date.now()): string {
  const n = daysAway(at, now);
  return Number.isNaN(n) ? "" : near(n) ?? dateText(at, { day: "numeric", month: "short" }).replace(/[.]/g, "").replace("-", " ");
}
/** Like `shortDay`, for the middle of a sentence: “tomorrow”, “Dec 29”. */
export const shortDayInside = (at: number | string, now = Date.now()) => near(daysAway(at, now))?.toLowerCase() ?? shortDay(at, now);

/** When something is due, said from today: “Today”, “Tomorrow”, “Was due Dec 29”, “Due Jan 4”. */
export function dueText(f: string, today: string): string {
  if (f === today) return tr("time.today");
  const n = daysAway(f, new Date(`${today}T12:00:00`).getTime());
  return n === 1 ? tr("time.tomorrow") : n === -1 ? tr("today.wasDueYesterday") : tr(n < 0 ? "today.wasDue" : "today.until", { day: shortDay(f) });
}

/** “claude-sonnet-5-6” becomes “Claude Sonnet 5.6”. */
export const modelName = (m: string) => isEngine(m) ? engine(m).name : m.split("-").map((x) => capitalize(x)).join(" ").replace(/(\d) (?=\d)/g, "$1.");

/** Where the part the app adds to a plan request starts: what the previous ones did. */
export const FROM_PLAN = "\n\nFrom the plan:";

/** “/prospect 3 in Lima” becomes what was asked, as a person would say it. */
export function humanRequest(text: string): string {
  const { command, rest } = splitCommand(text.split(FROM_PLAN)[0]);
  if (!command) return rest;
  return rest && command.id !== "dispatch" ? `${command.label}: ${rest}` : command.label;
}

/** The files every company has. Their names are in app/locales, under “files”. */
const KNOWN = /^(customers|experiments|cash|bills|support|requests|content|tasks|competitors|script)\.csv$|^(business|goals|voice|outreach|decisions|onboarding|plan|strategy|README)\.md$|^(sender|company)\.json$/;
export function fileName(filePath: string): string {
  const base = filePath.split("/").pop() ?? filePath;
  const second = /\/frames\/([\d.]+)\.png$/.exec(filePath)?.[1];
  if (second) return tr("names.second", { n: numberText(Number(second)) });
  const date = /^(\d{4}-\d{2}-\d{2})\.\w+$/.exec(base)?.[1];
  if (date) return longDate(date);
  return KNOWN.test(base) ? tr(`files.${base.replace(/\.\w+$/, "")}` as Key) : capitalize(base.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/\.\w+$/, "").replace(/[-_]+/g, " "));
}

const readable = (x: string) => capitalize(x.replace(/_/g, " "));
const label = (key: string, x: string) => (hasText(key) ? tr(key) : readable(x));
/** “next_step” becomes “Next step”. */
export const field = (c: string) => label(`fields.${c}`, c);
export const stage = (e: string) => label(`stages.${e}`, e);
/** What a column holds, as people read it: “high” becomes “High” and “sales”, the agent's name. What someone wrote stays as it is. */
export function valueText(column: string, v: string): string {
  if (column === "stage") return stage(v);
  if (["assignee", "requester", "agent", "who"].includes(column) && hasText(`agents.${v}.name`)) return tr(`agents.${v}.name` as Key);
  if (!["status", "type", "format", "priority", "fixed", "resolved", "similarity", "agent"].includes(column)) return v;
  return hasText(`statuses.${v}`) ? tr(`statuses.${v}` as Key) : hasText(`values.${v}`) ? tr(`values.${v}` as Key) : v;
}

export type Group = { id: string; text: string; steps: Step[] };
const TOGETHER = ["read", "searched", "web", "opened"] as const;
type Together = (typeof TOGETHER)[number];
const joins = (x: Step["type"]): x is Together => (TOGETHER as readonly string[]).includes(x);
/** Joins consecutive steps of the same type and agent: five reads are one line. */
export function groupSteps(steps: Step[]): Group[] {
  const g: Group[] = [];
  for (const p of steps) {
    const u = g.at(-1), prior = u?.steps[0];
    if (u && prior && joins(p.type) && prior.type === p.type && prior.agent === p.agent) { u.steps.push(p); u.text = tr(`steps.many.${p.type}`, { n: u.steps.length }); }
    else g.push({ id: p.id, text: p.text, steps: [p] });
  }
  return g;
}

/** Rows of a simple CSV, with quotes. */
export function csvRows(t: string): string[][] {
  const rows: string[][] = [[]];
  let field = "", within = false;
  const text = t.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (within) { if (c === '"' && text[i + 1] === '"') { field += c; i++; } else if (c === '"') within = false; else field += c; }
    else if (c === '"') within = true;
    else if (c === ",") { rows.at(-1)!.push(field); field = ""; }
    else if (c === "\n") { rows.at(-1)!.push(field); field = ""; rows.push([]); }
    else field += c;
  }
  rows.at(-1)!.push(field);
  return rows.filter((f) => f.some((x) => x.trim()));
}

/** Who can go on now that something finished, or nothing if nobody was waiting. */
export const whoIsNext = (ts: Task[] = []) => ts.map((x) => (x.assignee === "owner" ? tr("next.yours", { title: x.title }) : tr("next.theirs", { name: person(x.assignee).name, title: x.title }))).join(". ") || undefined;

/** What you wrote does not just sit there: someone will read it. */
export const willRead = () => tr("next.willRead");

/** For searching: without accents or capitals. */
export const flat = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
