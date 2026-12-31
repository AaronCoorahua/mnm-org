// Exits with 1 if the code changed after the last build (or if there is none). Used by start.cmd and start.sh.
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
const here = import.meta.dirname, built = path.join(here, ".next", "BUILD_ID");
const date = (p) => { const s = statSync(p); return s.isDirectory() ? Math.max(0, ...readdirSync(p).map((n) => date(path.join(p, n)))) : s.mtimeMs; };
const sources = ["app", "components", "lib", "public", "instrumentation.ts", "proxy.ts", "next.config.ts", "package-lock.json"].map((x) => path.join(here, x)).filter(existsSync);
process.exit(existsSync(built) && Math.max(...sources.map(date)) <= statSync(built).mtimeMs ? 0 : 1);
