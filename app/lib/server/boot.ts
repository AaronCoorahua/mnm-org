import "server-only";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadLanguage } from "./language";
import { py } from "./py";
import { DATA_DIR } from "./paths";
import { boot as startClock } from "./routines";

export async function boot() {
  await py("init").catch((e) => console.error("init:", e.message));
  loadLanguage();
  if (process.env.NODE_ENV !== "production") return;
  // This number is used to stop the app from outside: start.sh stop.
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(path.join(DATA_DIR, "app.pid"), String(process.pid));
  if (process.env.CLAUDE_BIN !== "none") startClock(); // This way the test in check.mjs does not start the real company's routines or tasks.
}
