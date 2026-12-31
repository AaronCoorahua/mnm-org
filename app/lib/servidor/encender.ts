import "server-only";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { py } from "./py";
import { DATOS } from "./rutas";
import { encender as reloj } from "./rutinas";

export async function encender() {
  await py("empezar").catch((e) => console.error("empezar:", e.message));
  if (process.env.NODE_ENV !== "production") return;
  // Con este número se apaga la app desde fuera: abrir.sh apagar.
  mkdirSync(DATOS, { recursive: true });
  writeFileSync(path.join(DATOS, "app.pid"), String(process.pid));
  if (process.env.CLAUDE_BIN !== "nadie") reloj(); // Así la prueba de comprobar.mjs no empieza rutinas ni tareas de la empresa de verdad.
}
