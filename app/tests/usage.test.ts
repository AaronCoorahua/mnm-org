import assert from "node:assert/strict";
import { test } from "node:test";
import { upToDate, costOf, together, percentText, bySpending, usageOf, returnsAt } from "../lib/usage.ts";

const now = Date.parse("2026-12-29T07:00:00Z"), H = 3_600_000;
const plan = (extra = {}) => ({ fetchedAtMs: now, utilization: { five_hour: { utilization: 10, resets_at: "2026-12-29T11:00:00Z" }, seven_day: { utilization: 40, resets_at: "2026-12-31T20:00:00Z" }, ...extra } });

test("each reply costs what Claude says", () => {
  // Taken from a real Opus 5.6 reply.
  assert.equal(costOf("claude-opus-5-6", { input_tokens: 2, output_tokens: 570, cache_creation_input_tokens: 42793, cache_creation: { ephemeral_1h_input_tokens: 42793 } }).toFixed(6), "0.353752");
  assert.equal(costOf("claude-sonnet-5-6", { cache_read_input_tokens: 1e6, cache_creation_input_tokens: 1e6 }), 2.6);
  assert.equal(costOf("claude-opus-5-6", {}), 0);
});

test("shares the total by what each one cost and within each window", () => {
  const u = usageOf(plan(), [{ t: now - H / 2, cost: 1, who: "sales" }, { t: now - H / 2, cost: 3 }, { t: now - 24 * H, cost: 4, who: "video" }, { t: now - 6 * 24 * H, cost: 99, who: "growth" }], now)!;
  assert.deepEqual(u.five.agents, { sales: 2.5 });
  assert.deepEqual(u.week.agents, { sales: 5, video: 20 });
  assert.deepEqual([together(u.week), bySpending(u).slice(0, 2)], [25, ["video", "sales"]]);
});

test("what the chat spent is not charged to the agents", () => {
  const u = usageOf(plan({ seven_day_breakdown: { rows: [{ key: "claude_code", percent: 50 }] } }), [{ t: now, cost: 1, who: "sales" }], now)!;
  assert.deepEqual([u.week.agents.sales, u.five.agents.sales], [20, 10]);
});

test("a window that already renewed goes back to zero, and without data it makes nothing up", () => {
  const u = usageOf({ ...plan(), utilization: { ...plan().utilization, five_hour: { utilization: 90, resets_at: "2026-12-29T06:00:00Z" } } }, [{ t: now, cost: 1, who: "sales" }], now)!;
  assert.deepEqual(u.five, { agents: {} });
  // What was saved when an agent finished is shown until the window renews.
  const saved = usageOf(plan(), [{ t: now, cost: 1, who: "sales" }], now)!;
  assert.deepEqual([upToDate(saved, now + H).five.agents, upToDate(saved, now + 5 * H).five, upToDate(saved, now + 5 * H).week.agents], [{ sales: 10 }, { agents: {} }, { sales: 40 }]);
  assert.deepEqual(usageOf(plan({ five_hour: { utilization: 0, resets_at: null } }), [], now)!.five, { resets: undefined, agents: {} });
  assert.deepEqual([usageOf(undefined, []), usageOf({ fetchedAtMs: now, utilization: { five_hour: null } }, [])], [null, null]);
});

test("is read at a glance", () => {
  assert.deepEqual([0, 0.04, 2.44, 17.46, 18, 100].map(percentText), ["0%", "<0.1%", "2.4%", "17.5%", "18%", "100%"]);
  const at = (s: string) => new Date(s).getTime();
  assert.equal(returnsAt(at("2026-12-29T06:05:00"), at("2026-12-29T01:00:00")), "today at 6:05 AM");
  assert.equal(returnsAt(at("2026-12-31T15:00:00"), at("2026-12-29T01:00:00")), "Thursday at 3:00 PM");
});
