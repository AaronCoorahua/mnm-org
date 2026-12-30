// Pone en la app de verdad el cambio que el Editor dejó en su copia, o lo quita. Lo lanza la app y corre aparte, porque la app se apaga mientras tanto.
// Si la versión nueva no se prepara o no abre, vuelve sola la anterior.
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import path from "node:path";

const ORG = path.resolve(import.meta.dirname, ".."), APP = path.join(ORG, "app"), TALLER = path.join(APP, ".datos", "editor"), ESTADO = path.join(TALLER, "estado.json"), PUERTO = Number(process.env.PORT ?? 4100), WINDOWS = process.platform === "win32", PYTHON = process.env.ORG_PYTHON ?? (WINDOWS ? "python" : "python3");
const c = JSON.parse(readFileSync(ESTADO, "utf8"));
const [de, a] = c.deshacer ? ["copia", "antes"] : ["antes", "copia"];
const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(NODE_|NEXT_|__NEXT|npm_|ORG_(QUIEN|MODULOS)$|CLAUDE)/i.test(k))), PORT: String(PUERTO) };
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const apuntar = (t) => appendFileSync(path.join(TALLER, "cambio.log"), `${new Date().toISOString()} ${t}\n`);
const poner = (x) => { writeFileSync(`${ESTADO}.tmp`, JSON.stringify({ ...c, error: undefined, ...x, t: Date.now() })); renameSync(`${ESTADO}.tmp`, ESTADO); };
const leer = (p) => (existsSync(p) ? readFileSync(p) : undefined);
const ps = (orden) => spawnSync("powershell", ["-NoProfile", "-Command", orden], { encoding: "utf8", windowsHide: true, env }).stdout.trim();
const guardar = (que) => spawnSync(PYTHON, ["scripts/org.py", "guardar", que], { cwd: ORG, windowsHide: true, env: { ...env, PYTHONIOENCODING: "utf-8" } });

/** Deja en la app los archivos de “antes” o de “copia”. */
function dejar(cual) {
  for (const r of c.archivos) {
    const origen = path.join(TALLER, cual, r), destino = path.join(ORG, r);
    if (existsSync(origen)) { mkdirSync(path.dirname(destino), { recursive: true }); copyFileSync(origen, destino); utimesSync(destino, new Date(), new Date()); } else rmSync(destino, { force: true });
  }
}
/** Cierra la app. En Windows también su ventana negra: desde quien atiende el puerto hacia arriba, hasta abrir.cmd. */
async function cerrar() {
  if (!WINDOWS) {
    const suyo = Number(leer(path.join(APP, ".datos", "app.pid")) ?? 0);
    const vive = () => { try { process.kill(suyo, 0); return true; } catch { return false; } };
    if (!suyo || !vive()) return;
    process.kill(suyo, "SIGTERM");
    for (let i = 0; i < 20 && vive(); i++) await espera(500);
    if (vive()) process.kill(suyo, "SIGKILL");
    return void (await espera(500));
  }
  const pid = Number(ps(`(Get-NetTCPConnection -LocalPort ${PUERTO} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess`));
  if (!pid) return;
  const todos = new Map(JSON.parse(ps("Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,CommandLine | ConvertTo-Json -Compress")).map((p) => [p.ProcessId, p]));
  let raiz = pid;
  for (let p = todos.get(pid), n = 0; p && n < 10; p = todos.get(p.ParentProcessId), n++) if ((p.CommandLine ?? "").toLowerCase().includes(path.join(ORG, "abrir.cmd").toLowerCase())) { raiz = p.ProcessId; break; }
  spawnSync("taskkill", ["/PID", String(raiz), "/T", "/F"], { windowsHide: true });
  await espera(1000);
}
const abrir = () => !WINDOWS ? spawn("sh", [path.join(ORG, "abrir.sh"), "callado"], { cwd: ORG, env, detached: true, stdio: "ignore" }).unref() : spawn("cmd", ["/d", "/s", "/c", `"start "" /min "${path.join(ORG, "abrir.cmd")}" callado"`], { cwd: ORG, env, windowsHide: true, windowsVerbatimArguments: true, stdio: "ignore" });
async function contesta(segundos) {
  const bien = async (r) => { try { return (await fetch(`http://127.0.0.1:${PUERTO}${r}`)).status === 200; } catch { return false; } };
  for (const fin = Date.now() + segundos * 1000; Date.now() < fin; await espera(1000)) if ((await bien("/")) && (await bien("/api/org")) && (await bien("/api/trabajos"))) return true;
  return false;
}
/** Windows suelta los archivos un instante después de cerrar. */
async function mover(desde, hacia) {
  for (let i = 0; ; i++) try { rmSync(hacia, { recursive: true, force: true }); return renameSync(desde, hacia); } catch (e) { if (i > 20) throw e; await espera(500); }
}

const NEXT = path.join(APP, ".next"), NEXT_ANTES = path.join(TALLER, "next-antes");
let cerrada = false;
async function volver(porque) {
  apuntar(`vuelve: ${porque}`);
  await cerrar();
  dejar(de);
  if (existsSync(NEXT_ANTES)) { await mover(NEXT_ANTES, NEXT); utimesSync(path.join(NEXT, "BUILD_ID"), new Date(), new Date()); }
  // Se escribe antes de abrir: la app lee en qué quedó al encenderse.
  poner({ fase: c.deshacer ? "aplicado" : "fallo", deshacer: undefined, error: `${porque} Dejé la app como estaba.` });
  abrir();
  apuntar((await contesta(240)) ? "la anterior abrió" : "la anterior tampoco abrió");
}

try {
  apuntar(`${c.deshacer ? "deshacer" : "poner"}: ${c.archivos.join(", ")}`);
  const choca = c.archivos.filter((r) => { const x = leer(path.join(ORG, r)), y = leer(path.join(TALLER, de, r)); return x ? !y || !x.equals(y) : Boolean(y); });
  if (choca.length) { poner({ fase: c.deshacer ? "aplicado" : "fallo", deshacer: undefined, error: `Mientras tanto alguien cambió lo mismo (${choca.join(", ")}). No toqué nada: descártalo y pídelo otra vez.` }); process.exit(0); }
  guardar("Antes de un cambio del Editor");
  await cerrar();
  cerrada = true;
  if (existsSync(NEXT)) await mover(NEXT, NEXT_ANTES);
  if (existsSync(path.join(NEXT_ANTES, "cache"))) cpSync(path.join(NEXT_ANTES, "cache"), path.join(NEXT, "cache"), { recursive: true });
  dejar(a);
  const prepara = spawnSync(...(WINDOWS ? ["cmd", ["/d", "/s", "/c", "npm run build"]] : ["npm", ["run", "build"]]), { cwd: APP, env, encoding: "utf8", windowsHide: true, timeout: 600_000 });
  if (prepara.status !== 0) { apuntar(`${prepara.stdout}\n${prepara.stderr}`.slice(-3000)); await volver("No se pudo preparar la versión nueva."); process.exit(0); }
  abrir();
  if (await contesta(90)) { poner({ fase: "aplicado", deshacer: undefined, ...(c.deshacer ? { archivos: [] } : {}) }); guardar(c.deshacer ? "Se deshizo el cambio del Editor" : "Cambio del Editor"); apuntar("listo"); }
  else await volver("La versión nueva no abrió.");
} catch (e) {
  apuntar(String(e?.stack ?? e));
  if (cerrada) await volver("Algo falló al ponerlo.").catch((x) => apuntar(String(x?.stack ?? x)));
  else poner({ fase: "fallo", error: "No pude empezar a ponerlo. La app quedó como estaba." });
}
process.exit(0);
