import assert from "node:assert/strict";
import { test } from "node:test";
import { agrupar, dia, duracion, filasCsv, nombreArchivo, pedidoHumano } from "../lib/frases.ts";
import type { Paso } from "../lib/tipos.ts";

test("tiempos que se leen de un vistazo", () => {
  assert.deepEqual([duracion(5_000), duracion(165_000), duracion(120_000), duracion(3_900_000)], ["5 s", "2 min 45 s", "2 min", "1 h 5 min"]);
  const hoy = new Date("2026-12-27T15:00:00").getTime();
  assert.deepEqual([dia("2026-12-27", hoy), dia("2026-12-26", hoy), dia("2026-12-28", hoy), dia("no", hoy)], ["Hoy", "Ayer", "Mañana", ""]);
});

test("nombres y pedidos sin claves internas", () => {
  assert.equal(pedidoHumano("/prospectar 3 de Lima"), "Buscar clientes: 3 de Lima");
  assert.equal(nombreArchivo("bandeja/2026-12-27-correo-acamar.md"), "Correo acamar");
  assert.equal(nombreArchivo("ventas/embudo.csv"), "Lista de clientes");
});

test("junta los pasos seguidos iguales, no los de otro agente", () => {
  const p = (id: string, tipo: Paso["tipo"], agente: Paso["agente"] = "manu"): Paso => ({ id, t: 0, agente, tipo, texto: id });
  assert.deepEqual(agrupar([p("a", "leyo"), p("b", "leyo"), p("c", "leyo", "ventas"), p("d", "penso"), p("e", "penso")]).map((g) => g.texto), ["Leyó 2 archivos", "c", "d", "e"]);
});

test("un CSV con comas, comillas y saltos dentro", () => {
  assert.deepEqual(filasCsv('a,b\r\n"x, ""y""","1\n2"\n\n'), [["a", "b"], ['x, "y"', "1\n2"]]);
});
