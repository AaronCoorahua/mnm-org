// Sale con 1 si el código cambió después de la última preparación (o si no hay ninguna). Lo usan abrir.cmd y abrir.sh.
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
const aqui = import.meta.dirname, hecho = path.join(aqui, ".next", "BUILD_ID");
const fecha = (r) => { const s = statSync(r); return s.isDirectory() ? Math.max(0, ...readdirSync(r).map((n) => fecha(path.join(r, n)))) : s.mtimeMs; };
const codigo = ["app", "components", "lib", "public", "instrumentation.ts", "proxy.ts", "next.config.ts", "package-lock.json"].map((r) => path.join(aqui, r)).filter(existsSync);
process.exit(existsSync(hecho) && Math.max(...codigo.map(fecha)) <= statSync(hecho).mtimeMs ? 0 : 1);
