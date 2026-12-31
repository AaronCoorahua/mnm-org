/**
 * How much of the Claude plan each agent used. Pure: takes data and returns figures.
 * Claude only gives the plan's total. Each agent's share is estimated from what each reply cost on this computer.
 */
import { AGENTS } from "./agents.ts";
import { dateText, numberText, tr, timeText } from "./i18n.ts";
import type { AgentId } from "./types.ts";

/** What part of the limit, from 0 to 100, each agent used. */
export type UsageWindow = { resets?: number; agents: Partial<Record<AgentId, number>> };
export type Usage = { t: number; five: UsageWindow; week: UsageWindow };
/** A Claude reply. Without `who`, it did not come from an agent of this app. */
export type Spending = { t: number; cost: number; who?: AgentId };

const HOUR = 3_600_000;
export const LASTS = { five: 5 * HOUR, week: 7 * 24 * HOUR };

/** Dollars per million tokens: what goes in, what comes out and what is reread from cache. They only weigh one model against another: with the plan nobody pays for this. */
const PRICES: [RegExp, number, number, number][] = [
  [/fable-5-2/, 8, 40, 0.2], [/fable/, 10, 50, 1], [/opus/, 4, 20, 0.2], [/sonnet/, 2, 10, 0.1], [/haiku/, 0.1, 0.5, 0.01],
];
type Tokens = { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number; cache_creation?: { ephemeral_1h_input_tokens?: number } };
export function costOf(model: string, u: Tokens): number {
  const [, enters, exits, reread] = PRICES.find(([m]) => m.test(model)) ?? PRICES[2];
  const hourCache = u.cache_creation?.ephemeral_1h_input_tokens ?? 0, short = (u.cache_creation_input_tokens ?? 0) - hourCache;
  return ((u.input_tokens ?? 0) * enters + (u.output_tokens ?? 0) * exits + (u.cache_read_input_tokens ?? 0) * reread + hourCache * enters * 2 + short * enters * 1.25) / 1e6;
}

type Limit = { utilization?: number | null; resets_at?: string | null } | null;
type Saved = { fetchedAtMs?: number; utilization?: { five_hour?: Limit; seven_day?: Limit; seven_day_breakdown?: { rows?: { key: string; percent: number }[] } | null } };

/** Joins what Claude says about the plan with what each reply cost on this computer. Without Claude's data there is nothing to show. */
export function usageOf(saved: Saved | undefined, expenses: Spending[], now = Date.now()): Usage | null {
  const u = saved?.utilization;
  if (!saved?.fetchedAtMs || typeof u?.five_hour?.utilization !== "number" || typeof u.seven_day?.utilization !== "number") return null;
  // For the week, Claude tells how much was Claude Code and how much the chat. For the 5 hours it does not.
  const code = u.seven_day_breakdown?.rows?.find((r) => r.key === "claude_code")?.percent ?? 100;
  const windowOf = (l: NonNullable<Limit>, lasts: number, part: number): UsageWindow => {
    const resets = Date.parse(l.resets_at ?? "") || undefined;
    if (resets && resets <= now) return { agents: {} };
    const since = (resets ?? now) - lasts, pct = l.utilization ?? 0;
    const own = expenses.filter((g) => g.t >= since), total = own.reduce((s, g) => s + g.cost, 0);
    const agents: UsageWindow["agents"] = {};
    if (total) for (const g of own) if (g.who) agents[g.who] = (agents[g.who] ?? 0) + (g.cost / total) * pct * part;
    return { resets, agents };
  };
  return { t: saved.fetchedAtMs, five: windowOf(u.five_hour, LASTS.five, 1), week: windowOf(u.seven_day, LASTS.week, code / 100) };
}

/** The measurement is good until the window renews; from then on, the agents have used nothing. */
export const upToDate = (u: Usage, now = Date.now()): Usage => { const v = (x: UsageWindow): UsageWindow => (x.resets && x.resets <= now ? { agents: {} } : x); return { ...u, five: v(u.five), week: v(u.week) }; };

export const together = (v: UsageWindow) => Object.values(v.agents).reduce((s, n) => s + n, 0);
/** The agents, first the one that used the most in the week. */
export const bySpending = (u: Usage) => AGENTS.map((a) => a.id).sort((a, b) => (u.week.agents[b] ?? 0) - (u.week.agents[a] ?? 0));
/** “18%”, “2.4%”, “<0.1%”. */
export const percentText = (n: number) => (n > 0 && n < 0.1 ? "<0.1%" : `${numberText(n, { maximumFractionDigits: 1 })}%`);
/** When it goes back to zero: “today at 6:50 AM”, “Thursday at 3:00 PM”. */
export function returnsAt(at: number, now = Date.now()): string {
  const time = timeText(at);
  return new Date(now).toDateString() === new Date(at).toDateString() ? tr("usage.today", { time }) : tr("usage.onDay", { day: dateText(at, { weekday: "long" }), time });
}
