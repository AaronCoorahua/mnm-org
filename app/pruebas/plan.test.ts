import assert from "node:assert/strict";
import { test } from "node:test";
import { DEL_PLAN, pedidoHumano } from "../lib/frases.ts";
import { columna, despierta, diaSemana, duenio, entre, leFalta, listas, rango, sinRepetir, sumar } from "../lib/plan.ts";
import type { Tarea } from "../lib/tipos.ts";

const t = (x: Partial<Tarea>): Tarea => ({ id: "1", tarea: "x", para: "ventas", pide: "manu", estado: "por_hacer", inicio: "2026-12-28", fin: "2026-12-29", despues_de: "", pedido: "", nota: "", resultado: "", trabajo: "", terminada: "", creada: "", fija: "no", ...x });

test("la columna de una tarea la dice su trabajo", () => {
  const x = t({ estado: "en_marcha", trabajo: "a" });
  for (const [estado, col] of [["marcha", "en_marcha"], ["listo", "por_revisar"], ["fallo", "por_hacer"], ["detenido", "por_hacer"]] as const) assert.equal(columna(x, [{ id: "a", estado }]), col);
  assert.equal(columna(t({ estado: "en_marcha" })), "en_marcha");
  assert.equal(columna(t({ estado: "hecho", trabajo: "a" }), [{ id: "a", estado: "marcha" }]), "hecho");
});

test("solo están listas las de un agente, que ya tocan y no esperan a nadie", () => {
  const ts = [t({ id: "1", para: "direccion" }), t({ id: "2", despues_de: "1" }), t({ id: "3" }), t({ id: "4", inicio: "2027-01-04", fin: "2027-01-04" }), t({ id: "5", despues_de: "6" }), t({ id: "6", estado: "hecho" })];
  assert.deepEqual(listas(ts, "2026-12-28").map((x) => x.id), ["3", "5"]);
  assert.deepEqual(leFalta(ts[1], ts).map((x) => x.id), ["1"]);
});

test("al terminar una, sigue la que solo esperaba por ella, salvo que su fecha importe", () => {
  const lejos = { inicio: "2027-01-04", fin: "2027-01-06" };
  const ts = [t({ id: "1" }), t({ id: "2", despues_de: "1", ...lejos }), t({ id: "3", despues_de: "1", fija: "si", ...lejos }), t({ id: "4", despues_de: "1,5", ...lejos }), t({ id: "5" }), t({ id: "6", despues_de: "1", fija: "si" })];
  assert.deepEqual(despierta("1", ts, "2026-12-28").map((x) => x.id), ["2", "6"]);
});

test("los días cruzan meses y años, y el calendario va de lunes a domingo", () => {
  assert.equal(sumar("2026-12-31", 1), "2027-01-01");
  assert.equal(entre("2026-12-28", "2027-01-04"), 7);
  assert.equal(diaSemana("2026-12-28"), 0);
  const r = rango([t({ inicio: "2026-12-24", fin: "2027-02-10" })], "2026-12-27");
  assert.deepEqual([r[0], r.at(-1), r.length % 7], ["2026-12-21", "2027-02-14", 0]);
});

test("sabe de quién es cada archivo y no repite un pase", () => {
  assert.deepEqual(["ventas/fichas/a.md", "bandeja/2026-12-27-correo-frio-x.md", "bandeja/2026-12-27-publicacion-x.md", "semanas/2026-12-28/growth.md", "semanas/2026-12-28/plan.md", "empresa/metas.md", "videos/x/guion.csv"].map(duenio), ["ventas", "ventas", "growth", "growth", "manu", undefined, "video"]);
  const p = { de: "ventas", a: "growth", que: "x" } as const;
  assert.deepEqual(sinRepetir([{ ...p, t: 1000 }, { ...p, t: 2000 }]).map((x) => x.t), [2000]);
});

test("un encargo del plan se muestra sin lo que agrega la app", () => assert.equal(pedidoHumano(`/correo Ana${DEL_PLAN} tarea 2`), "Escribir un correo: Ana"));
