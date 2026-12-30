import assert from "node:assert/strict";
import { test } from "node:test";
import { solas } from "../lib/hoy.ts";
import { RUTINAS, cuandoCorre, proxima, sinAtender, toca } from "../lib/rutinas.ts";
import type { Org, Tarea, Trabajo } from "../lib/tipos.ts";

const en = (d: number, h: number, m = 0) => new Date(2027, 0, d, h, m); // 4 ene 2027 es lunes
const diaria = { activa: true, dias: [1, 2, 3, 4, 5], hora: "07:15" }, lunes = { activa: true, dias: [1], hora: "07:00" };

test("cada rutina corre una vez, y solo lo semanal se recupera otro día", () => {
  assert.ok(!toca(diaria, en(1, 9).getTime(), en(4, 7, 14)), "todavía no es la hora");
  assert.ok(toca(diaria, 0, en(4, 7, 15)) && toca(diaria, 0, en(4, 22)));
  assert.ok(!toca(diaria, en(4, 9).getTime(), en(4, 10)), "ya corrió hoy");
  assert.ok(toca(diaria, en(4, 9).getTime(), en(5, 8)), "al día siguiente, otra vez");
  assert.ok(!toca(diaria, 0, en(9, 12)), "el sábado no se recupera lo del viernes");
  assert.ok(toca(lunes, 0, en(6, 9)), "se perdió el lunes: corre el miércoles");
  assert.ok(!toca(lunes, en(6, 9).getTime(), en(7, 9)), "y no se repite");
  assert.ok(!toca({ ...lunes, activa: false }, 0, en(4, 9)));
  assert.ok(!toca(lunes, en(4, 8).getTime(), en(4, 9)), "encendida después de su hora: espera a la próxima");
  assert.equal(proxima(lunes, en(4, 8)), en(11, 7).getTime());
  assert.equal(proxima({ ...lunes, dias: [] }, en(4, 8)), undefined);
  assert.deepEqual([[1, 2, 3, 4, 5], [1], [2, 4]].map(cuandoCorre), ["De lunes a viernes", "Los lunes", "Los martes y jueves"]);
});

const tarea = (x: Partial<Tarea>): Tarea => ({ id: "1", tarea: "x", para: "ventas", pide: "manu", estado: "por_hacer", inicio: "2027-01-04", fin: "2027-01-04", despues_de: "", pedido: "", nota: "", resultado: "", trabajo: "", terminada: "", creada: "", fija: "no", ...x });
const org = (x: object) => ({ tareas: [], hoy: "2027-01-04", bandeja: [], embudo: [], ...x }) as unknown as Org;

test("una tarea sigue sola a otra de un agente, pero espera a la persona", () => {
  const listo = { id: "a", estado: "listo", archivos: ["bandeja/b.md"] } as Trabajo;
  const ts = [tarea({ id: "1", estado: "por_revisar", trabajo: "a" }), tarea({ id: "2", despues_de: "1" }), tarea({ id: "3", para: "direccion" }), tarea({ id: "4", despues_de: "3" }), tarea({ id: "5", inicio: "2027-01-05" }), tarea({ id: "6", trabajo: "fallida" })];
  assert.deepEqual(solas(org({ tareas: ts }), [listo]).map((t) => t.id), ["2"]);
  assert.deepEqual(solas(org({ tareas: ts, bandeja: [{ archivo: "b.md", datos: {} }] }), [listo]), [], "si dejó un texto por aprobar, espera");
});

test("el repaso se salta si ya hay trabajo o mucho por revisar", () => {
  const sobra = RUTINAS.find((r) => r.id === "repaso")!.sobra!;
  assert.equal(sobra(org({ tareas: [tarea({}), tarea({ para: "direccion" }), tarea({ inicio: "2027-01-05" })] }), 2), undefined);
  assert.ok(sobra(org({ tareas: [tarea({}), tarea({}), tarea({})] }), 0) && sobra(org({}), 10) && !sobra(org({}), 9));
});

test("no gasta en dar seguimiento a lo que ya está preparado", () => {
  const a = { empresa: "Acamar", etapa: "por_escribir", fecha_proximo: "2027-01-04" }, sobra = RUTINAS.find((r) => r.id === "seguimiento")!.sobra!;
  assert.equal(sobra(org({ embudo: [a] }), 0), undefined);
  assert.ok(sobra(org({ embudo: [a], bandeja: [{ datos: { empresa: "ACAMAR" } }] }), 0));
  assert.ok(sobra(org({ embudo: [a], tareas: [tarea({ pedido: "/correo Acamar" })] }), 0));
  assert.equal(sinAtender(org({ embudo: [{ ...a, etapa: "perdido" }, { ...a, fecha_proximo: "" }] })).length, 0);
});
