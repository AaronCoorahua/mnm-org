// Dice si la app está sana. Sin nada más, lo rápido: tipos, estilo y pruebas. Con --todo, además la prepara y la abre en otro puerto.
//   node app/comprobar.mjs            la carpeta donde está este archivo
//   node comprobar.mjs <org> --todo   la copia del Editor, con el comprobador de la app de verdad
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const carpeta = process.argv.slice(2).find((a) => !a.startsWith("--"));
const org = path.resolve(carpeta ?? path.join(import.meta.dirname, "..")), app = path.join(org, "app"), PUERTO = 4109;
// La copia no tiene sus propios módulos: usa los de la app que la contiene.
let casa = app;
while (!existsSync(path.join(casa, "node_modules", "next"))) { const arriba = path.dirname(casa); if (arriba === casa) { console.error("No encuentro node_modules."); process.exit(1); } casa = arriba; }
const PYTHON = process.env.ORG_PYTHON ?? (process.platform === "win32" ? "python" : "python3");
const bin = (...p) => path.join(casa, "node_modules", ...p);
const env = { ...process.env, ORG_MODULOS: casa, PYTHONIOENCODING: "utf-8", PYTHONDONTWRITEBYTECODE: "1", CLAUDE_BIN: "nadie" }; // Al probarla, nadie puede lanzar agentes.

const correr = (que, cmd, args, cwd = app) => new Promise((ok) => {
  const h = spawn(cmd, args, { cwd, env, windowsHide: true });
  let t = "";
  for (const s of [h.stdout, h.stderr]) s.on("data", (d) => { t += d; });
  h.on("error", (e) => ok({ que, bien: false, texto: String(e) }));
  h.on("close", (c) => ok({ que, bien: c === 0, texto: t.trim() }));
});
const contar = (rs) => {
  const mal = rs.filter((r) => !r.bien);
  for (const r of mal) console.log(`\n${r.que}: no pasa\n${r.texto.slice(-3000)}`);
  if (mal.length) process.exit(1);
};

const pruebas = readdirSync(path.join(app, "pruebas")).filter((n) => n.endsWith(".test.ts")).map((n) => path.join("pruebas", n));
contar(await Promise.all([
  correr("Tipos", process.execPath, [bin("typescript", "bin", "tsc"), "--noEmit"]),
  correr("Estilo", process.execPath, [bin("eslint", "bin", "eslint.js"), "."]),
  correr("Pruebas de la app", process.execPath, ["--test", ...pruebas]),
  // Las reglas de scripts/ui/UI.md: no pasa si queda una pista sin corregir ni explicar con “ui: ok”.
  correr("Diseño", PYTHON, ["../scripts/ui/revisar.py", "app", "components"]).then((r) => ({ ...r, bien: r.bien && /^0 pistas/m.test(r.texto) })),
  correr("Pruebas de los datos", PYTHON, ["scripts/org.py", "probar"], org),
]));

if (process.argv.includes("--todo")) {
  contar([await correr("Preparar la app", process.execPath, [bin("next", "dist", "bin", "next"), "build"])]);
  const h = spawn(process.execPath, [bin("next", "dist", "bin", "next"), "start", "-H", "127.0.0.1", "-p", String(PUERTO)], { cwd: app, env, windowsHide: true, stdio: "ignore" });
  const abre = async (r) => { try { return (await fetch(`http://127.0.0.1:${PUERTO}${r}`)).status; } catch { return 0; } };
  const mal = [];
  for (const r of ["/", "/plan", "/clientes", "/equipo", "/agente/ventas", "/api/org", "/api/trabajos", "/api/rutinas", "/api/uso"]) {
    let s = 0;
    for (let i = 0; i < 40 && !s; i++) if (!(s = await abre(r))) await new Promise((x) => setTimeout(x, 500));
    if (s !== 200) mal.push(`${r} contesta ${s || "nada"}`);
  }
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(h.pid), "/T", "/F"], { windowsHide: true }); else h.kill();
  contar([{ que: "Abrir la app", bien: !mal.length, texto: mal.join("\n") }]);
}
console.log("Todo bien.");
process.exit(0);
