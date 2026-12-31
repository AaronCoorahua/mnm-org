import { dateText, tr } from "./i18n.ts";
import { column, weekdayOf, between, addDays } from "./plan.ts";
import type { Draft, Piece, Task, Job } from "./types";

export const formatName = (p: Piece) => tr(`content.formats.${p.format}`);
/** The day that counts: the one it went out or the one it will. */
export const when = (p: Piece) => p.published_on || p.date;
export const draftOf = (p: Piece, drafts: Draft[]) => drafts.find((b) => b.header.piece === p.id);

/** The calendar by weeks, Monday to Sunday: first this one and the ones ahead, and at the end the past ones. A piece that was never published counts in this one. */
export function perWeek(pieces: Piece[], today: string): { monday: string; pieces: Piece[] }[] {
  const mondayOf = (f: string) => addDays(f, -weekdayOf(f)), thisWeek = mondayOf(today);
  const weeks = new Map<string, Piece[]>([[thisWeek, []]]);
  for (const p of pieces) {
    if ((p.status !== "planned" && p.status !== "published") || !when(p)) continue;
    const l = mondayOf(when(p)), k = p.status === "planned" && l < thisWeek ? thisWeek : l;
    weeks.set(k, [...(weeks.get(k) ?? []), p]);
  }
  const s = [...weeks].map(([monday, ps]) => ({ monday, pieces: ps.sort((a, b) => when(a).localeCompare(when(b)) || Number(a.id) - Number(b.id)) }));
  return [...s.filter((x) => x.monday >= thisWeek).sort((a, b) => a.monday.localeCompare(b.monday)), ...s.filter((x) => x.monday < thisWeek).sort((a, b) => b.monday.localeCompare(a.monday))];
}

export type Progress = "published" | "needs_telling" | "ready" | "overdue" | "doing" | "to_start";
/** How far along a piece is. Two days after going out, the person can already be asked how it went. */
export function progress(p: Piece, x: { tasks: Task[]; jobs?: Job[]; drafts: Draft[]; today: string }): Progress {
  if (p.status === "published") return !p.result && p.published_on && between(p.published_on, x.today) >= 2 ? "needs_telling" : "published";
  if (draftOf(p, x.drafts)) return "ready";
  const t = x.tasks.find((y) => y.id === p.task);
  if (t && column(t, x.jobs) === "doing") return "doing";
  return p.date < x.today ? "overdue" : "to_start";
}

/** What a text to review is called: its subject or, if it belongs to a calendar piece, the hook. */
export const nameOf = (b: Draft, pieces: Piece[]) => b.header.subject || pieces.find((p) => p.id === b.header.piece)?.hook;
/** When a draft is due to go out, or nothing if it is not from the calendar. */
export function pieceLeaves(b: Draft, pieces: Piece[], today: string): string | undefined {
  const f = pieces.find((p) => p.id === b.header.piece)?.date;
  if (!f || f <= today) return f && tr("content.goesOutToday");
  return f === addDays(today, 1) ? tr("content.goesOutTomorrow") : tr("content.goesOutOn", { date: dateText(f, { weekday: "long", day: "numeric", month: "long" }) });
}
