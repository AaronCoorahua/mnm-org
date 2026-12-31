// Turns videos/<topic>/index.html into images or an MP4. The page runs inside the browser, without internet.
//   node scripts/video.mjs frames <topic> 1080x1920 1.5,4,8
//   node scripts/video.mjs final <topic> 1080x1920
// seek may return GSAP's timeline, which looks like a promise that never ends: that is why nothing is returned below.
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ORG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = path.join(ORG, "app"), { chromium } = createRequire(path.join(APP, "package.json"))("playwright-core");
const FPS = 30;

const [mode, topic, size = "1080x1920", moments = ""] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
if (!["frames", "final"].includes(mode) || !/^[\w-]+$/.test(topic ?? "") || !(width > 0 && width <= 3840 && height > 0 && height <= 3840)) {
  console.error("Usage: node scripts/video.mjs frames|final <topic> 1080x1920 [1.5,4,8]");
  process.exit(1);
}
const folder = path.join(ORG, "videos", topic);
if (!existsSync(path.join(folder, "index.html"))) { console.error(`videos/${topic}/index.html is missing`); process.exit(1); }

// The animation library comes with the app; the template looks for it in videos/base.
const gsap = path.join(ORG, "videos/base/gsap.min.js");
if (!existsSync(gsap)) copyFileSync(path.join(APP, "node_modules/gsap/dist/gsap.min.js"), gsap);

/** The browser you already have: Chrome or Edge. */
async function openBrowser() {
  for (const channel of ["chrome", "msedge"]) try { return await chromium.launch({ channel, args: ["--force-color-profile=srgb", "--hide-scrollbars"] }); } catch { /* try the other one */ }
  console.error("Making videos needs Chrome or Edge.");
  process.exit(1);
}
/** The computer's ffmpeg or, if there is none, the one in Python's imageio-ffmpeg package. */
function findFfmpeg() {
  if (!spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).error) return "ffmpeg";
  const r = spawnSync(process.platform === "win32" ? "python" : "python3", ["-c", "import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())"], { encoding: "utf8" });
  if (r.status !== 0) throw new Error("The final video needs ffmpeg. Install it, or run: pip install imageio-ffmpeg");
  return r.stdout.trim();
}

const browser = await openBrowser();
try {
  const page = await browser.newPage({ viewport: { width, height } });
  // What a page can load: what is in videos/. Nothing from the internet or from other files on the computer.
  const allowed = [pathToFileURL(path.join(ORG, "videos")).href.toLowerCase() + "/"];
  await page.route("**/*", (r) => { const u = new URL(r.request().url()).href.toLowerCase(); return u.startsWith("data:") || u.startsWith("blob:") || allowed.some((p) => u.startsWith(p)) ? r.continue() : r.abort(); });
  page.on("pageerror", (e) => console.error("Error on the page:", e.message));
  page.on("requestfailed", (r) => console.error("Did not load:", r.url()));
  await page.goto(pathToFileURL(path.join(folder, "index.html")).href);
  const length = await page.evaluate(() => window.ready);
  if (!(length > 0 && length <= 180)) throw new Error(`window.ready must give the length in seconds (it gave ${length})`);
  console.log(`It lasts ${length} s`);

  if (mode === "frames") {
    mkdirSync(path.join(folder, "frames"), { recursive: true });
    const shots = [];
    for (const t of moments.split(",").map(Number).filter((n) => n >= 0 && n <= length)) {
      await page.evaluate((s) => { window.seek(s); }, t);
      const output = path.join(folder, "frames", `${t.toFixed(1)}.png`);
      shots.push([t, (await page.screenshot({ path: output })).toString("base64")]);
      console.log(output);
    }
    // All together on one sheet: they are checked at a glance and take much less than opening them one by one.
    const sheet = await browser.newPage({ viewport: { width: 1600, height: 400 } });
    await sheet.setContent(`<body style="margin:12px;display:grid;grid-template-columns:repeat(${width > height ? 3 : 5},1fr);gap:12px;background:#777;font:600 20px sans-serif;color:#fff">${shots.map(([t, b]) => `<div>${t} s<img style="width:100%;display:block" src="data:image/png;base64,${b}"></div>`).join("")}`);
    await sheet.screenshot({ path: path.join(folder, "sheet.png"), fullPage: true });
    console.log(`All together: ${path.join(folder, "sheet.png")}`);
  } else {
    const ffmpeg = findFfmpeg();
    const music = path.join(ORG, "videos/base/music.wav"); // If you put one there, it is added on its own.
    const hasMusic = existsSync(music);
    const output = path.join(folder, `${topic}.mp4`);
    const ff = spawn(ffmpeg, ["-y", "-f", "image2pipe", "-framerate", `${FPS}`, "-c:v", "mjpeg", "-i", "-", ...(hasMusic ? ["-i", music, "-af", `afade=t=out:st=${Math.max(0, length - 1.5)}:d=1.5`, "-c:a", "aac", "-b:a", "192k"] : []),
      "-t", `${length}`, "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-r", `${FPS}`, "-movflags", "+faststart", output], { stdio: ["pipe", "ignore", "pipe"] });
    let error = "";
    ff.stderr.on("data", (c) => { error = (error + c).slice(-3000); });
    ff.stdin.on("error", () => {});
    const end = new Promise((r) => ff.on("close", r));
    for (let i = 0; i < Math.round(FPS * length); i++) {
      await page.evaluate((s) => { window.seek(s); }, i / FPS);
      if (!ff.stdin.write(await page.screenshot({ type: "jpeg", quality: 95 }))) await Promise.race([new Promise((r) => ff.stdin.once("drain", r)), end]);
      if (ff.exitCode !== null) break;
    }
    ff.stdin.end();
    if (await end) throw new Error(error);
    console.log(output);
  }
} finally { await browser.close(); }
