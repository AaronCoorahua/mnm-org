import assert from "node:assert/strict";
import { test } from "node:test";
import { campo, nombreModelo } from "../lib/frases.ts";
import { miDia, suele } from "../lib/hoy.ts";
import { LISTAS, hallar } from "../lib/listas.ts";
import type { Org, Tarea, Trabajo } from "../lib/tipos.ts";

const tarea = (x: Partial<Tarea>): Tarea => ({ id: "1", tarea: "x", para: "ventas", pide: "manu", estado: "por_hacer", inicio: "2026-12-28", fin: "2026-12-28", despues_de: "", pedido: "", nota: "", resultado: "", trabajo: "", terminada: "", creada: "", fija: "no", ...x });
const trabajo = (x: Partial<Trabajo>): Trabajo => ({ id: "a", agente: "ventas", equipo: ["ventas"], pedido: "hola", inicio: 0, fin: 1000, estado: "listo", archivos: [], pasos: 1, desdeApp: true, solo: false, visto: false, motor: "claude", intento: 1, corregido: false, ...x });
const org = (x: Partial<Org>) => ({ tareas: [], hoy: "2026-12-28", meta: "", bandeja: [], enviados: [], embudo: [], etapas: [], ...x }) as unknown as Org;
const borrador = { archivo: "b.md", fecha: "", datos: {}, cuerpo: "" };
const claves = (d: ReturnType<typeof miDia>) => d.revisar.map((r) => [r.borrador?.archivo, r.tarea?.id, r.trabajo?.id]);

test("una tarea terminada que dejó un borrador se revisa una sola vez", () => {
  const o = org({ bandeja: [borrador], tareas: [tarea({ estado: "por_revisar", trabajo: "a" })] });
  assert.deepEqual(claves(miDia(o, [trabajo({ archivos: ["bandeja/b.md"] })])), [["b.md", "1", "a"]]);
  // Enviado el borrador, queda la tarea; dada por buena, no queda nada.
  assert.deepEqual(claves(miDia({ ...o, bandeja: [] }, [trabajo({})])), [[undefined, "1", "a"]]);
  assert.deepEqual(claves(miDia(org({ tareas: [tarea({ estado: "hecho", trabajo: "a" })] }), [trabajo({ visto: true })])), []);
});

test("lo suelto se ve hasta leerlo, y las rutinas del día no se repiten", () => {
  const ts = [trabajo({}), trabajo({ id: "b", visto: true }), trabajo({ id: "c", pedido: "/hoy" }), trabajo({ id: "d", pedido: "/cierre hablé con Ana" }), trabajo({ id: "e", estado: "marcha" }), trabajo({ id: "f", estado: "fallo" }), trabajo({ id: "g", estado: "detenido" })];
  const d = miDia(org({}), ts);
  assert.deepEqual(claves(d).map((x) => x[2]), ["a", "f"]);
  assert.deepEqual(d.marcha.map((t) => t.id), ["e"]);
});

test("lo mío: lo que ya toca, lo que viene, y nunca lo que espera a otro", () => {
  const d = miDia(org({ tareas: [tarea({ id: "1", para: "direccion" }), tarea({ id: "2", para: "direccion", inicio: "2026-12-30" }), tarea({ id: "3", para: "direccion", despues_de: "1" }), tarea({ id: "4", para: "direccion", inicio: "2027-02-01" }), tarea({ id: "5" }), tarea({ id: "6", trabajo: "z", estado: "por_hacer" }), tarea({ id: "7", inicio: "2027-01-02" })] }), []);
  assert.deepEqual([d.ahora, d.pronto, d.listas, d.fallidas].map((l) => l.map((t) => t.id)), [["1"], ["2"], ["5"], ["6"]]);
  assert.equal(d.sigue?.id, "7");
});

test("cuánto suele tardar y con qué modelo", () => {
  assert.equal(suele([trabajo({ fin: 9000 }), trabajo({ fin: 2000 }), trabajo({ fin: 3000 }), trabajo({ fin: 99, estado: "fallo" })], () => true), 3000);
  assert.equal(suele([], () => true), undefined);
  assert.equal(nombreModelo("claude-sonnet-5-6"), "Claude Sonnet 5.6");
});

test("un archivo citado se encuentra donde esté hoy, y si no existe no se ofrece", () => {
  const hay = [...Object.keys(LISTAS), "bandeja/a.md", "bandeja/enviado/b.md", "bandeja/descartado/a.md"];
  assert.deepEqual(["bandeja/a.md", "bandeja/b.md", "ventas/embudo.csv", "ventas/fichas/x.md", "bandeja/../a.md"].map((r) => hallar(r, hay)), ["bandeja/a.md", "bandeja/enviado/b.md", "ventas/embudo.csv", undefined, undefined]);
  assert.equal(campo("proximo_paso"), "Próximo paso");
});
