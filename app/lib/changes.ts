import { tr } from "./i18n.ts";

/** What the person changed in a text, told briefly, so the agent learns from it. */
const split = (t: string) => t.replace(/\r/g, "").split(/\n+|(?<=[.!?…])\s+/).map((x) => x.trim()).filter(Boolean);
const compact = (t: string) => (t.length > 260 ? `${t.slice(0, 259).trimEnd()}…` : t);

/** “Removed: … Added: …” for each different part, or nothing if only a space changed. */
export function whatChanged(before: string, after: string): string | undefined {
  const a = split(before), b = split(after), n = a.length, m = b.length;
  if (n * m > 250_000) return undefined; // A text this long is not a draft.
  const common = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
  const changes: string[] = [];
  let removed: string[] = [], placed: string[] = [];
  const closes = () => {
    if (removed.length || placed.length) changes.push([removed.length && tr("changes.removed", { text: compact(removed.join(" ")) }), placed.length && tr("changes.added", { text: compact(placed.join(" ")) })].filter(Boolean).join(" "));
    removed = []; placed = [];
  };
  for (let i = 0, j = 0; i < n || j < m;) {
    if (i < n && j < m && a[i] === b[j]) { closes(); i++; j++; }
    else if (j >= m || (i < n && common[i + 1][j] >= common[i][j + 1])) removed.push(a[i++]);
    else placed.push(b[j++]);
  }
  closes();
  return changes.length ? changes.slice(0, 6).join(" / ") : undefined;
}
