import "server-only";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "./paths";

// Global: Next may load this file more than once and they all have to talk about the same clock.
const g = globalThis as unknown as { giveOrg?: () => void; soonOrg?: NodeJS.Timeout };
export const onWake = (give: () => void) => { g.giveOrg = give; };
/** Something happened that may put someone to work: look now, without waiting for the next minute. Several things in a row are one single look. */
export function wake(inSeconds = 2) {
  clearTimeout(g.soonOrg);
  g.soonOrg = setTimeout(() => g.giveOrg?.(), inSeconds * 1000);
}

/** Something you wrote that Coordination has not read yet. */
export type Message = { where: string; text: string };
const QUEUE = path.join(DATA_DIR, "messages.json");
export function messages(): Message[] { try { return existsSync(QUEUE) ? JSON.parse(readFileSync(QUEUE, "utf8")) : []; } catch { return []; } }
export function leaveMessages(rs: Message[]) { mkdirSync(DATA_DIR, { recursive: true }); writeFileSync(QUEUE, JSON.stringify(rs, null, 2)); }
/** A correction made before it is read replaces the previous one. It waits a little in case you are still typing. */
export function notify(r: Message) { leaveMessages([...messages().filter((x) => x.where !== r.where), r]); wake(8); }
