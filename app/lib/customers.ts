import { tr } from "./i18n.ts";
import type { Activity, Customer, Org } from "./types";

export const CLOSED = ["lost", "do_not_contact"];
export const isActive = (a: Customer) => !CLOSED.includes(a.stage);
/** From first contact until they buy, it goes cold if nobody talks in this time. */
const SILENCE = 14;

export const activityOf = (o: Pick<Org, "activity">, a: Customer) => o.activity.filter((x) => x.customer === a.id);

/** The last time something happened with them. Notes and stage changes do not count: those are ours. */
export function lastContact(a: Customer, activity: Activity[]): string {
  return activity.filter((x) => x.customer === a.id && x.type !== "note" && x.type !== "stage").reduce((u, x) => (x.date > u ? x.date : u), a.last_contact);
}

/** Why this customer may be slipping away, or nothing if it is going well. */
export function neglect(a: Customer, activity: Activity[], today: string): string | undefined {
  if (!isActive(a) || a.stage === "customer") return undefined;
  if (!a.next_step) return tr("customers.noNextStep");
  if (!a.next_date) return tr("customers.noDate");
  if (a.next_date < today) return tr("customers.datePassed");
  const u = lastContact(a, activity), days = u ? Math.round((Date.parse(today) - Date.parse(u)) / 86_400_000) : 0;
  return days > SILENCE ? tr("customers.silent", { days }) : undefined;
}

export type SortKey = "company" | "stage" | "date" | "contact" | "priority";
const WEIGHT: Record<string, number> = { high: 0, medium: 1, low: 2 };
/** What comes first, on top. Those without the value go below, and the closed ones always last. */
export function sortRows(o: Pick<Org, "customers" | "stages" | "activity">, by: SortKey, reversed = false): Customer[] {
  const sortValue = (a: Customer): string | number => ({ company: a.company.toLowerCase(), stage: -o.stages.indexOf(a.stage), date: a.next_date, contact: lastContact(a, o.activity), priority: WEIGHT[a.priority] ?? 1 })[by];
  return [...o.customers].sort((a, b) => {
    const c = Number(!isActive(a)) - Number(!isActive(b));
    if (c) return c;
    const x = sortValue(a), y = sortValue(b);
    if (x === "" || y === "") return Number(x === "") - Number(y === "");
    return (typeof x === "number" ? x - Number(y) : x.localeCompare(String(y))) * (reversed ? -1 : 1) || (WEIGHT[a.priority] ?? 1) - (WEIGHT[b.priority] ?? 1) || a.company.localeCompare(b.company);
  });
}
