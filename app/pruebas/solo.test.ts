import assert from "node:assert/strict";
import { test } from "node:test";
import { loQueCambio } from "../lib/cambios.ts";
import { RUTINAS } from "../lib/rutinas.ts";
import { enPausa, porCorregir, porReintentar } from "../lib/solo.ts";
import type { Org, Tarea, Trabajo } from "../lib/tipos.ts";

const MIN = 60_000, ahora = new Date(2027, 0, 5, 12).getTime();
const trabajo = (x: Partial<Trabajo>) => ({ id: "a", agente: "ventas", equipo: ["ventas"], pedido: "/seguimiento", inicio: ahora - 40 * MIN, fin: ahora - 30 * MIN, estado: "fallo", archivos: [], pasos: 1, desdeApp: true, solo: true, visto: false, motor: "claude", intento: 1, corregido: false, ...x }) as Trabajo;
const tarea = (x: Partial<Tarea>) => ({ id: "1", para: "ventas", estado: "en_marcha", trabajo: "a", ...x }) as Tarea;
const cupo = "You've hit your limit · resets 3pm";

test("lo que falló solo se intenta otra vez, una sola y después de un rato", () => {
  const vuelve = (t: Partial<Trabajo>, ts: Tarea[] = []) => porReintentar({ tareas: ts }, [trabajo(t)], ahora).length;
  assert.equal(vuelve({}), 1);
  assert.equal(vuelve({ pedido: "Escríbele a Ana" }), 0, "sin tarea ni comando no se sabe qué era");
  assert.equal(vuelve({ pedido: "Escríbele a Ana" }, [tarea({})]), 1);
  assert.equal(vuelve({}, [tarea({ estado: "hecho" })]), 0, "ya la dieron por hecha");
  for (const no of [{ intento: 2 }, { solo: false }, { visto: true }, { estado: "detenido" as const }, { fin: ahora - 5 * MIN }, { fin: ahora - 1500 * MIN }]) assert.equal(vuelve(no), 0, JSON.stringify(no));
});

test("sin cupo nadie empieza solo por una hora, y después se vuelve a probar", () => {
  assert.deepEqual(enPausa([trabajo({ error: cupo })], ahora), { hasta: ahora + 30 * MIN, porque: "Claude Code se quedó sin cupo." });
  assert.equal(enPausa([trabajo({ error: cupo, fin: ahora - 61 * MIN })], ahora), undefined);
  assert.equal(enPausa([trabajo({ error: "Se interrumpió antes de terminar." })], ahora), undefined);
  assert.equal(enPausa([trabajo({ error: cupo }), trabajo({ id: "b", estado: "listo", fin: ahora - MIN })], ahora), undefined, "lo último salió bien");
  assert.equal(enPausa([trabajo({ error: cupo, solo: false })], ahora), undefined, "lo que pediste tú no frena a nadie");
  assert.equal(porReintentar({ tareas: [] }, [trabajo({ error: cupo })], ahora).length, 0);
  assert.equal(porReintentar({ tareas: [] }, [trabajo({ error: cupo, intento: 3, fin: ahora - 61 * MIN })], ahora).length, 1);
});

test("un borrador que no pasa el control se corrige una vez, si no lo tocaste y no depende de ti", () => {
  const b = (x: object = {}) => ({ archivo: "x.md", fecha: new Date(ahora - 31 * MIN).toISOString(), datos: {}, cuerpo: "", avisos: ["Suena a carta formal"], ...x });
  const va = (bo: object, t: Partial<Trabajo> = {}) => porCorregir({ bandeja: [b(bo)] } as Pick<Org, "bandeja">, [trabajo({ estado: "listo", archivos: ["bandeja/x.md"], ...t })], ahora).map((x) => x.avisos);
  assert.deepEqual(va({}), [["Suena a carta formal"]]);
  assert.deepEqual(va({ avisos: ["Falta tu firma con nombre", "Suena a carta formal"] }), [["Suena a carta formal"]]);
  assert.deepEqual([va({ avisos: [] }), va({ avisos: ["Falta tu firma con nombre"] }), va({ fecha: new Date(ahora).toISOString() }), va({}, { corregido: true }), va({}, { solo: false }), va({}, { archivos: [] })], [[], [], [], [], [], []]);
});

test("dice qué cambiaste, solo lo distinto", () => {
  assert.equal(loQueCambio("Estimada Ana:\nLe escribo por su web. Saludos.", "Hola, Ana:\nLe escribo por su web. Saludos."), "Quitó: “Estimada Ana:” Puso: “Hola, Ana:”");
  assert.equal(loQueCambio("Uno. Dos. Tres.", "Uno. Tres."), "Quitó: “Dos.”");
  assert.equal(loQueCambio("Uno.\nDos.", "Uno.\nDos.\nAdiós."), "Puso: “Adiós.”");
  assert.equal(loQueCambio("Hola.\n\nChau.", "Hola.\r\nChau. "), undefined);
});

test("aprende cuando hay de qué", () => {
  const sobra = (porAprender: string[]) => RUTINAS.find((r) => r.id === "aprender")!.sobra!({ porAprender, hoy: "2027-01-05" } as Org, 0);
  assert.ok(sobra([]) && sobra(["2027-01-04"]) && sobra(["2027-01-05", "2027-01-05"]));
  assert.ok(!sobra(["2027-01-05", "2027-01-05", "2027-01-04"]) && !sobra(["2027-01-02"]));
});
