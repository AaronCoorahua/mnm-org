// Exits with 1 if a library is missing or is not the version package-lock.json asks for: after a git pull there may be new ones. Used by start.cmd and start.sh.
import { readFileSync } from "node:fs";
import path from "node:path";

/** The libraries in `lock` that `there`, what npm wrote down when installing, does not have. The optional ones depend on each computer. */
export const missing = (lock, there) => Object.entries(lock.packages).filter(([k, x]) => k && !x.optional && !x.devOptional && there.packages[k]?.version !== x.version).map(([k]) => k);
export const check = (here) => {
  const read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
  try { return missing(read("package-lock.json"), read("node_modules/.package-lock.json")); } catch { return ["everything"]; }
};
if (process.argv[1] === import.meta.filename) process.exit(check(import.meta.dirname).length ? 1 : 0);
