import "server-only";
import { execFile, spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { partes, pideAprobar, prohibidos, porReiniciar, type Editor } from "../editor";
import { Aviso } from "./py";
import { despertar } from "./reloj";
import { ORG, TALLER, TALLER_COPIA } from "./rutas";
import { cambiados, guardarCambio, leerCambio, olvidarCambio } from "./taller";
import { detalle, listar } from "./trabajos";

const APP = path.join(ORG, "app");
const g = globalThis as unknown as { probandoOrg?: boolean };

/** Lo que muestra la app: en qué va el cambio y qué versión se está usando. */
export function editor(): Editor {
  const c = leerCambio(), id = path.join(APP, ".next", "BUILD_ID");
  return { cambio: c, toca: partes(c?.archivos ?? []), version: existsSync(id) ? readFileSync(id, "utf8") : "" };
}

/** Las líneas exactas que cambian. */
export function diferencia(): string {
  const r = spawnSync("git", ["diff", "--no-index", "--no-color", "--no-ext-diff", "--ignore-space-at-eol", "--", "antes", "copia"], { cwd: TALLER, encoding: "utf8", windowsHide: true, maxBuffer: 20e6 }).stdout ?? "";
  const quiero = new Set(leerCambio()?.archivos ?? []);
  return r.split(/^(?=diff --git )/m).filter((x) => [...quiero].some((a) => x.split("\n", 1)[0].includes(`/${a}`))).join("");
}

function probar() {
  if (g.probandoOrg) return;
  g.probandoOrg = true;
  // Prueba la copia con el comprobador de la app de verdad: el que está en la copia lo pudo cambiar el Editor.
  execFile(process.execPath, [path.join(APP, "comprobar.mjs"), TALLER_COPIA, "--todo"], { cwd: APP, encoding: "utf8", windowsHide: true, timeout: 600_000, maxBuffer: 20e6, env: { ...process.env, NODE_OPTIONS: "" } }, (e, salida, error) => {
    g.probandoOrg = false;
    const c = leerCambio();
    if (c?.fase !== "probando") return;
    if (e) guardarCambio({ ...c, fase: "fallo", error: `No pasó las pruebas.\n${(salida.trim() || error.trim() || "Tardaron demasiado.").slice(-1500)}` });
    else guardarCambio({ ...c, fase: pideAprobar(c.archivos) ? "por_aprobar" : "en_espera", error: undefined });
    despertar();
  });
}

/** Lo que sigue con el cambio del Editor. Se mira con cada latido. Devuelve si la app está por reiniciarse: entonces nadie más empieza. */
export function paso(): boolean {
  const c = leerCambio();
  if (!c) return false;
  if (c.fase === "trabajando") {
    const t = detalle(c.trabajo);
    if (t?.estado === "marcha") return false;
    const archivos = cambiados(), malos = prohibidos(archivos);
    if (!archivos.length) olvidarCambio(); // Solo contestó una pregunta, o no llegó a cambiar nada.
    else if (t?.estado !== "listo") guardarCambio({ ...c, archivos, fase: "fallo", error: "Se quedó a medias." });
    else if (malos.length) guardarCambio({ ...c, archivos, fase: "fallo", error: `Tocó algo que solo se cambia a mano en el código: ${malos.join(", ")}.` });
    else { guardarCambio({ ...c, archivos, fase: "probando", error: undefined }); probar(); }
  } else if (c.fase === "probando") probar(); // La app se cerró a mitad de las pruebas.
  else if (c.fase === "en_espera" && !listar().some((t) => t.estado === "marcha")) {
    guardarCambio({ ...c, fase: "aplicando" });
    // Queda suelto de esta app: así cerrarla no lo cierra a él. En Windows hace falta “start”.
    if (process.platform !== "win32") spawn(process.execPath, [path.join(APP, "cambio.mjs")], { cwd: ORG, detached: true, stdio: "ignore" }).unref();
    else spawn("cmd", ["/d", "/s", "/c", `"start "" /b "${process.execPath}" "${path.join(APP, "cambio.mjs")}""`], { cwd: ORG, windowsHide: true, windowsVerbatimArguments: true, detached: true, stdio: "ignore" }).unref();
  } else if (c.fase === "aplicando" && Date.now() - c.t > 15 * 60_000) guardarCambio({ ...c, fase: "fallo", deshacer: undefined, error: "Se cortó mientras se ponía. Mira si la app quedó bien; si no, mira docs/PROBLEMAS.md." });
  return porReiniciar(leerCambio());
}

export function decidir(accion: string) {
  const c = leerCambio();
  if (!c) throw new Aviso("Ese cambio ya no está.");
  if (accion === "aplicar" && c.fase === "por_aprobar") guardarCambio({ ...c, fase: "en_espera" });
  else if (accion === "deshacer" && c.fase === "aplicado" && c.archivos.length) guardarCambio({ ...c, fase: "en_espera", deshacer: true, error: undefined });
  else if (accion === "descartar" && (c.fase === "por_aprobar" || c.fase === "fallo")) olvidarCambio();
  else if (accion === "descartar" && c.fase === "en_espera") { if (c.deshacer) guardarCambio({ ...c, fase: "aplicado", deshacer: undefined }); else olvidarCambio(); }
  else throw new Aviso("Eso ya no se puede hacer con este cambio.");
  despertar();
}
