// seek puede devolver la línea de tiempo de GSAP, que parece una promesa sin fin: por eso no se devuelve nada.
// Convierte videos/<tema>/index.html en imágenes o en un MP4. La página corre dentro del navegador, sin internet.
//   node scripts/video.mjs imagenes <tema> 1080x1920 1.5,4,8
//   node scripts/video.mjs final <tema> 1080x1920
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ORG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = path.join(ORG, "app"), { chromium } = createRequire(path.join(APP, "package.json"))("playwright-core");
const FPS = 30;

const [modo, tema, medida = "1080x1920", momentos = ""] = process.argv.slice(2);
const [ancho, alto] = medida.split("x").map(Number);
if (!["imagenes", "final"].includes(modo) || !/^[\w-]+$/.test(tema ?? "") || !(ancho > 0 && ancho <= 3840 && alto > 0 && alto <= 3840)) {
  console.error("Uso: node scripts/video.mjs imagenes|final <tema> 1080x1920 [1.5,4,8]");
  process.exit(1);
}
const carpeta = path.join(ORG, "videos", tema);
if (!existsSync(path.join(carpeta, "index.html"))) { console.error(`Falta videos/${tema}/index.html`); process.exit(1); }

// La animación viene con la app; la plantilla la busca en videos/base.
const gsap = path.join(ORG, "videos/base/gsap.min.js");
if (!existsSync(gsap)) copyFileSync(path.join(APP, "node_modules/gsap/dist/gsap.min.js"), gsap);

/** El navegador que ya tengas: Chrome o Edge. */
async function abrir() {
  for (const channel of ["chrome", "msedge"]) try { return await chromium.launch({ channel, args: ["--force-color-profile=srgb", "--hide-scrollbars"] }); } catch { /* se prueba el otro */ }
  console.error("Hace falta Chrome o Edge para hacer videos.");
  process.exit(1);
}
/** El ffmpeg del equipo o, si no hay, el que trae el paquete imageio-ffmpeg de Python. */
function conFfmpeg() {
  if (!spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).error) return "ffmpeg";
  const r = spawnSync(process.platform === "win32" ? "python" : "python3", ["-c", "import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())"], { encoding: "utf8" });
  if (r.status !== 0) throw new Error("Hace falta ffmpeg para el video final. Instálalo, o corre: pip install imageio-ffmpeg");
  return r.stdout.trim();
}

const navegador = await abrir();
try {
  const pagina = await navegador.newPage({ viewport: { width: ancho, height: alto } });
  // Lo que una página puede cargar: lo que hay en videos/. Nada de internet ni de otros archivos del equipo.
  const permitidas = [pathToFileURL(path.join(ORG, "videos")).href.toLowerCase() + "/"];
  await pagina.route("**/*", (r) => { const u = new URL(r.request().url()).href.toLowerCase(); return u.startsWith("data:") || u.startsWith("blob:") || permitidas.some((p) => u.startsWith(p)) ? r.continue() : r.abort(); });
  pagina.on("pageerror", (e) => console.error("Error en la página:", e.message));
  pagina.on("requestfailed", (r) => console.error("No cargó:", r.url()));
  await pagina.goto(pathToFileURL(path.join(carpeta, "index.html")).href);
  const dura = await pagina.evaluate(() => window.ready);
  if (!(dura > 0 && dura <= 180)) throw new Error(`window.ready debe dar la duración en segundos (dio ${dura})`);
  console.log(`Dura ${dura} s`);

  if (modo === "imagenes") {
    mkdirSync(path.join(carpeta, "imagenes"), { recursive: true });
    const vistas = [];
    for (const t of momentos.split(",").map(Number).filter((n) => n >= 0 && n <= dura)) {
      await pagina.evaluate((s) => { window.seek(s); }, t);
      const salida = path.join(carpeta, "imagenes", `${t.toFixed(1)}.png`);
      vistas.push([t, (await pagina.screenshot({ path: salida })).toString("base64")]);
      console.log(salida);
    }
    // Todas juntas en una hoja: se revisan de un vistazo y ocupan mucho menos que abrirlas una por una.
    const hoja = await navegador.newPage({ viewport: { width: 1600, height: 400 } });
    await hoja.setContent(`<body style="margin:12px;display:grid;grid-template-columns:repeat(${ancho > alto ? 3 : 5},1fr);gap:12px;background:#777;font:600 20px sans-serif;color:#fff">${vistas.map(([t, b]) => `<div>${t} s<img style="width:100%;display:block" src="data:image/png;base64,${b}"></div>`).join("")}`);
    await hoja.screenshot({ path: path.join(carpeta, "hoja.png"), fullPage: true });
    console.log(`Todas juntas: ${path.join(carpeta, "hoja.png")}`);
  } else {
    const ffmpeg = conFfmpeg();
    const musica = path.join(ORG, "videos/base/musica.wav"); // Si pones una, se agrega sola.
    const con = existsSync(musica);
    const salida = path.join(carpeta, `${tema}.mp4`);
    const ff = spawn(ffmpeg, ["-y", "-f", "image2pipe", "-framerate", `${FPS}`, "-c:v", "mjpeg", "-i", "-", ...(con ? ["-i", musica, "-af", `afade=t=out:st=${Math.max(0, dura - 1.5)}:d=1.5`, "-c:a", "aac", "-b:a", "192k"] : []),
      "-t", `${dura}`, "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-r", `${FPS}`, "-movflags", "+faststart", salida], { stdio: ["pipe", "ignore", "pipe"] });
    let error = "";
    ff.stderr.on("data", (c) => { error = (error + c).slice(-3000); });
    ff.stdin.on("error", () => {});
    const fin = new Promise((r) => ff.on("close", r));
    for (let i = 0; i < Math.round(FPS * dura); i++) {
      await pagina.evaluate((s) => { window.seek(s); }, i / FPS);
      if (!ff.stdin.write(await pagina.screenshot({ type: "jpeg", quality: 95 }))) await Promise.race([new Promise((r) => ff.stdin.once("drain", r)), fin]);
      if (ff.exitCode !== null) break;
    }
    ff.stdin.end();
    if (await fin) throw new Error(error);
    console.log(salida);
  }
} finally { await navegador.close(); }
