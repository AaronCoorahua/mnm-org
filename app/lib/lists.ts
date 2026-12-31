import type { AgentId } from "./types";

/** The company's lists, which live in the database. The key is the name agents cited them by when they were files: those links open today's list. */
export const LISTS: Record<string, { table: string; from: AgentId }> = {
  "sales/customers.csv": { table: "customers", from: "sales" },
  "growth/experiments.csv": { table: "experiments", from: "growth" },
  "growth/content.csv": { table: "content", from: "growth" },
  "growth/competitors.csv": { table: "competitors", from: "growth" },
  "finance/cash.csv": { table: "cash", from: "finance" },
  "finance/bills.csv": { table: "bills", from: "finance" },
  "operations/support.csv": { table: "support", from: "operations" },
  "product/requests.csv": { table: "requests", from: "product" },
  "company/tasks.csv": { table: "tasks", from: "coordinator" },
};

/** Where a file cited by an agent is today, or nothing if it no longer exists. A draft changes folder when sent or discarded. */
export function locate(filePath: string, existing: string[] = []): string | undefined {
  const n = /^drafts\/([^/]+)$/.exec(filePath)?.[1];
  return [filePath, ...(n ? [`drafts/sent/${n}`, `drafts/discarded/${n}`] : [])].find((r) => existing.includes(r));
}
