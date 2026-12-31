import assert from "node:assert/strict";
import { test } from "node:test";
import { newCall, newCommand, newPaths, newPerson } from "../lib/legacy.ts";
import { step } from "../lib/server/log.ts";

test("conversations from before 0.3.0 are read with the names of today", () => {
  assert.deepEqual(["/correo Ana", "/radar", "/hoy", "/hoyo", "hola /hoy"].map(newCommand), ["/email Ana", "/radar", "/today", "/hoyo", "hola /hoy"]);
  assert.equal(newPaths("Está en ventas/fichas/ana.md, bandeja/2027-01-04-correo-ana.md y semanas/2027-01-04/finanzas.md."), "Está en sales/profiles/ana.md, drafts/2027-01-04-correo-ana.md y weeks/2027-01-04/finance.md.");
  assert.equal(newPaths("empresa/metas.md producto/fichas/pago.md videos/demo/imagenes/2.5.png growth/competencia/2027-01-04.md"), "company/goals.md product/specs/pago.md videos/demo/frames/2.5.png growth/competitors/2027-01-04.md");
  assert.equal(newPaths("El área de ventas/marketing y ../mi-app/empresa/a.md no cambian."), "El área de ventas/marketing y ../mi-app/empresa/a.md no cambian.");
  assert.equal(newCall('python "scripts/org.py" nueva actividad "x"'), 'python "scripts/org.py" add activity "x"');
  assert.deepEqual([newPerson("ventas"), newPerson("sales")], ["sales", "sales"]);
  assert.deepEqual(step({ type: "tool_use", name: "Bash", input: { command: "python scripts/org.py lista clientes" } }, "C:/x/mnm-org"), { type: "checked", text: "Looked at the customers", now: "Looking at the customers", detail: "python scripts/org.py list customers" });
});
