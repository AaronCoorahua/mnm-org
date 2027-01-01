// Tells whether the app is healthy. On its own, the quick part: types, style and tests. With --all, it also builds the app and opens it on another port.
//   node app/check.mjs [--all]
import { spawn, spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

const org = path.join(import.meta.dirname, ".."), app = path.join(org, "app"), PORT = 4109;
const PYTHON = process.env.ORG_PYTHON ?? (process.platform === "win32" ? "python" : "python3");
const bin = (...p) => path.join(app, "node_modules", ...p);
const env = { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONDONTWRITEBYTECODE: "1", CLAUDE_BIN: "none" }; // While testing, nobody can launch agents.

const run = (what, cmd, args, cwd = app) => new Promise((ok) => {
  const h = spawn(cmd, args, { cwd, env, windowsHide: true });
  let t = "";
  for (const s of [h.stdout, h.stderr]) s.on("data", (d) => { t += d; });
  h.on("error", (e) => ok({ what, ok: false, text: String(e) }));
  h.on("close", (c) => ok({ what, ok: c === 0, text: t.trim() }));
});
const report = (rs) => {
  const bad = rs.filter((r) => !r.ok);
  for (const r of bad) console.log(`\n${r.what}: failed\n${r.text.slice(-3000)}`);
  if (bad.length) process.exit(1);
};

const tests = readdirSync(path.join(app, "tests")).filter((n) => n.endsWith(".test.ts")).map((n) => path.join("tests", n));
report(await Promise.all([
  run("Types", process.execPath, [bin("typescript", "bin", "tsc"), "--noEmit"]),
  run("Style", process.execPath, [bin("eslint", "bin", "eslint.js"), "."]),
  run("App tests", process.execPath, ["--test", ...tests]),
  // The rules in scripts/ui/UI.md: it fails if a hint is left neither fixed nor explained with “ui: ok”.
  run("Design", PYTHON, ["../scripts/ui/check.py", "app", "components"]).then((r) => ({ ...r, ok: r.ok && /^0 hints/m.test(r.text) })),
  run("Data tests", PYTHON, ["scripts/org.py", "test"], org),
]));

if (process.argv.includes("--all")) {
  report([await run("Build the app", process.execPath, [bin("next", "dist", "bin", "next"), "build"])]);
  const h = spawn(process.execPath, [bin("next", "dist", "bin", "next"), "start", "-H", "127.0.0.1", "-p", String(PORT)], { cwd: app, env, windowsHide: true, stdio: "ignore" });
  const opens = async (r) => { try { return (await fetch(`http://127.0.0.1:${PORT}${r}`)).status; } catch { return 0; } };
  const bad = [];
  for (const r of ["/", "/plan", "/customers", "/history", "/team", "/agent/sales", "/api/org", "/api/jobs", "/api/routines", "/api/usage", "/api/engines"]) {
    let s = 0;
    for (let i = 0; i < 40 && !s; i++) if (!(s = await opens(r))) await new Promise((x) => setTimeout(x, 500));
    if (s !== 200) bad.push(`${r} answered ${s || "nothing"}`);
  }
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(h.pid), "/T", "/F"], { windowsHide: true }); else h.kill();
  report([{ what: "Open the app", ok: !bad.length, text: bad.join("\n") }]);
}
console.log("All good.");
process.exit(0);
