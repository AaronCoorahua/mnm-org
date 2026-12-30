import assert from "node:assert/strict";
import { test } from "node:test";
import { descuido, ordenar, ultimoContacto } from "../lib/clientes.ts";
import type { Actividad, Cliente } from "../lib/tipos";

const ag = (id: string, x: Partial<Cliente> = {}) => ({ id, empresa: id, etapa: "conversacion", proximo_paso: "Llamar", fecha_proximo: "2027-01-05", ultimo_contacto: "", prioridad: "media", ...x }) as Cliente;
const act = (cliente: string, tipo: Actividad["tipo"], fecha: string) => ({ id: fecha, cliente, tipo, fecha, que: "x", quien: "direccion" }) as Actividad;

test("una nota nuestra no cuenta como contacto; una llamada sí", () => {
  assert.equal(ultimoContacto(ag("1", { ultimo_contacto: "2026-12-01" }), [act("1", "nota", "2026-12-20"), act("2", "llamada", "2026-12-22")]), "2026-12-01");
  assert.equal(ultimoContacto(ag("1"), [act("1", "llamada", "2026-12-10"), act("1", "correo", "2026-12-18")]), "2026-12-18");
});

test("avisa cuando un cliente se puede perder", () => {
  const hoy = "2027-01-04";
  assert.equal(descuido(ag("1"), [], hoy), undefined);
  assert.equal(descuido(ag("1", { proximo_paso: "" }), [], hoy), "Sin próximo paso");
  assert.equal(descuido(ag("1", { fecha_proximo: "2027-01-03" }), [], hoy), "Se pasó la fecha");
  assert.equal(descuido(ag("1"), [act("1", "correo", "2026-12-15")], hoy), "20 días en silencio");
  assert.equal(descuido(ag("1", { etapa: "perdido", proximo_paso: "" }), [], hoy), undefined);
});

test("primero lo que vence antes, luego lo que no tiene fecha y al final lo cerrado", () => {
  const o = { etapas: ["por_escribir", "conversacion", "perdido"], actividad: [], embudo: [ag("cerrada", { etapa: "perdido", fecha_proximo: "2026-01-01" }), ag("sinfecha", { fecha_proximo: "" }), ag("b", { fecha_proximo: "2027-01-09" }), ag("a")] };
  assert.deepEqual(ordenar(o, "fecha").map((a) => a.id), ["a", "b", "sinfecha", "cerrada"]);
  assert.deepEqual(ordenar(o, "fecha", true).map((a) => a.id), ["b", "a", "sinfecha", "cerrada"]);
});
