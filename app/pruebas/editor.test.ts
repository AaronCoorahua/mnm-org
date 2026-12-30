import assert from "node:assert/strict";
import { test } from "node:test";
import { partes, pendiente, pideAprobar, porReiniciar, prohibidos, type Fase } from "../lib/editor.ts";
import { miDia, solas } from "../lib/hoy.ts";
import { listas, porAprobar } from "../lib/plan.ts";
import type { Org, Tarea } from "../lib/tipos.ts";

test("solo lo que se ve se pone sin preguntar", () => {
  for (const a of ["app/components/hoy/hoy.tsx", "app/app/globals.css", "app/app/plan/page.tsx", "app/lib/frases.ts", "app/public/icon.svg", "app/pruebas/hoy.test.ts", "docs/GUIA.md"]) assert.ok(!pideAprobar([a]), a);
  for (const a of ["scripts/org.py", "scripts/datos.py", "app/lib/servidor/plan.ts", "app/app/api/org/route.ts", "app/instrumentation.ts", "app/next.config.ts", "abrir.cmd", "abrir.sh", "plantillas/vacia/empresa/voz.md", "otro.txt"]) assert.ok(pideAprobar(["app/lib/frases.ts", a]), a);
  assert.deepEqual(partes(["app/components/a.tsx", "app/lib/b.ts", "scripts/datos.py"]), ["las pantallas", "cómo se guardan los datos"]);
});

test("el Editor no puede tocar permisos, paquetes ni lo que lo controla", () => {
  const no = [".claude/settings.json", ".claude/agents/editor.md", "CLAUDE.md", "scripts/ui/UI.md", "scripts/ui/revisar.py", "app/package.json", "app/package-lock.json", "app/proxy.ts", "app/lib/puerta.ts", "app/lib/editor.ts", "app/lib/servidor/editor.ts", "app/lib/servidor/taller.ts", "app/lib/servidor/trabajos.ts", "app/app/api/editor/route.ts", "app/app/api/trabajos/route.ts", "app/cambio.mjs", "app/comprobar.mjs"];
  assert.deepEqual(prohibidos([...no, "app/lib/frases.ts", "scripts/org.py"]), no);
});

const t = (x: Partial<Tarea>): Tarea => ({ id: "1", tarea: "x", para: "editor", pide: "ventas", estado: "por_hacer", inicio: "2027-01-04", fin: "2027-01-04", despues_de: "", pedido: "", nota: "", resultado: "", trabajo: "", terminada: "", creada: "", fija: "no", ...x });
test("lo que otro le pide al Editor espera tu visto bueno; lo que pides tú, no", () => {
  const ts = [t({ id: "1" }), t({ id: "2", pide: "direccion" }), t({ id: "3", pide: "editor" }), t({ id: "4", para: "ventas" }), t({ id: "5", estado: "hecho" })];
  const o = { tareas: ts, hoy: "2027-01-04", bandeja: [], embudo: [] } as unknown as Org;
  assert.deepEqual(ts.filter(porAprobar).map((x) => x.id), ["1", "3"]);
  assert.deepEqual(solas(o).map((x) => x.id), ["2", "4"], "no empieza sola");
  assert.deepEqual(listas(ts, o.hoy).map((x) => x.id), ["2", "4"], "ni con “Empezar todas”");
  assert.deepEqual(miDia(o).aprobar.map((x) => x.id), ["1", "3"]);
});

test("un cambio sin poner frena otro pedido, y solo el que está por ponerse frena a los demás", () => {
  const c = (fase: Fase) => ({ trabajo: "a", fase, archivos: [], t: 0 });
  assert.ok(pendiente(c("fallo")) && pendiente(c("por_aprobar")) && !pendiente(c("aplicado")) && !pendiente(undefined));
  assert.ok(porReiniciar(c("en_espera")) && porReiniciar(c("aplicando")) && !porReiniciar(c("probando")));
});
