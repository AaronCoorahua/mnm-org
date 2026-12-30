import assert from "node:assert/strict";
import { test } from "node:test";
import { avance, porSemana, salePieza } from "../lib/contenido.ts";
import type { Borrador, Pieza, Tarea } from "../lib/tipos.ts";

const pieza = (x: Partial<Pieza>) => ({ id: "1", gancho: "g", fecha: "", publicado: "", resultado: "", tarea: "", estado: "en_plan", formato: "publicacion", ...x }) as Pieza;
const hoy = "2026-12-30"; // miércoles

test("el calendario empieza en esta semana, y lo que se pasó de fecha no se pierde de vista", () => {
  const s = porSemana([pieza({ id: "1", fecha: "2027-01-05" }), pieza({ id: "2", fecha: "2026-12-22" }), pieza({ id: "3", fecha: "2026-12-21", publicado: "2026-12-23", estado: "publicado" }), pieza({ id: "4", estado: "idea" }), pieza({ id: "5", fecha: "2027-01-04", estado: "descartado" })], hoy);
  assert.deepEqual(s.map((x) => [x.lunes, x.piezas.map((p) => p.id)]), [["2026-12-28", ["2"]], ["2027-01-04", ["1"]], ["2026-12-21", ["3"]]]);
  assert.deepEqual(porSemana([], hoy), [{ lunes: "2026-12-28", piezas: [] }]);
});

test("en qué va cada pieza", () => {
  const b = { archivo: "a.md", datos: { pieza: "1" } } as unknown as Borrador, x = { tareas: [{ id: "7", estado: "en_marcha", trabajo: "" } as Tarea], bandeja: [], hoy };
  assert.equal(avance(pieza({ fecha: "2027-01-05" }), x), "por_empezar");
  assert.equal(avance(pieza({ fecha: "2027-01-05", tarea: "7" }), x), "en_marcha");
  assert.equal(avance(pieza({ fecha: "2026-12-29" }), x), "atrasada");
  assert.equal(avance(pieza({ fecha: "2026-12-29" }), { ...x, bandeja: [b] }), "lista");
  assert.equal(avance(pieza({ estado: "publicado", publicado: "2026-12-29" }), x), "publicado");
  assert.equal(avance(pieza({ estado: "publicado", publicado: "2026-12-28" }), x), "falta_contar");
  assert.deepEqual(["2026-12-30", "2026-12-31", "2027-01-05"].map((fecha) => salePieza(b, [pieza({ fecha })], hoy)), ["Publícalo hoy", "Sale mañana", "Sale el martes 5 de enero"]);
  assert.equal(salePieza(b, [], hoy), undefined);
});
