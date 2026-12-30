import assert from "node:assert/strict";
import { test } from "node:test";
import { separar } from "../lib/agentes.ts";
import { permitida } from "../lib/puerta.ts";
import { acortar, enCurso, limpiarPedido, lineas, pasosDe, turnosDe } from "../lib/servidor/registro.ts";

const ORG = "C:\\Users\\X\\Proyectos\\mnm-org";
const l = (o: object) => JSON.stringify(o);

test("solo le responde a la propia app", () => {
  assert.ok(permitida("GET", "127.0.0.1:4100", null, null));
  assert.ok(permitida("POST", "localhost:4100", "http://localhost:4100", "same-origin"));
  assert.ok(!permitida("GET", "malo.com:4100", null, null));
  assert.ok(!permitida("GET", null, null, null));
  assert.ok(!permitida("POST", "localhost:4100", "https://malo.com", "cross-site"));
  assert.ok(!permitida("POST", "localhost:4100", null, null));
  assert.ok(!permitida("POST", "localhost:4100", "http://localhost:3000", "same-site"));
});

test("separa el comando de lo que se escribió", () => {
  assert.deepEqual([separar("/correo Ana\nhola").comando?.id, separar("/correo Ana\nhola").resto], ["correo", "Ana\nhola"]);
  assert.equal(separar("/hoy").comando?.agente, "manu");
  assert.equal(separar("/nada x").comando, undefined);
  assert.equal(separar(" hola ").resto, "hola");
});

test("acorta las rutas de Windows, con cualquier barra y mayúscula", () => {
  assert.equal(acortar("Ver C:\\Users\\X\\Proyectos\\mnm-org\\ventas\\embudo.csv y c:/users/x/proyectos/docs/A.md", ORG), "Ver ventas/embudo.csv y docs/A.md");
});

test("quita las etiquetas que agrega Claude", () => {
  assert.equal(limpiarPedido("<command-message>x</command-message><command-name>/hoy</command-name><command-args></command-args>"), "/hoy");
  assert.equal(limpiarPedido("<system-reminder>no</system-reminder>hola"), "hola");
  assert.equal(limpiarPedido("<local-command-stdout>x</local-command-stdout>"), "");
});

test("de un registro a turnos y pasos, sin repetir el pedido y aguantando una línea a medias", () => {
  const ls = lineas([
    l({ type: "queue-operation", operation: "enqueue", content: "hola", timestamp: "2026-12-27T10:00:00Z" }),
    l({ type: "user", timestamp: "2026-12-27T10:00:01Z", message: { role: "user", content: "hola" } }),
    '{"type":"api-request","x":1}',
    l({ type: "assistant", uuid: "a", timestamp: "2026-12-27T10:00:02Z", message: { role: "assistant", stop_reason: "tool_use", content: [{ type: "thinking", thinking: "" }, { type: "thinking", thinking: "mm" }, { type: "tool_use", id: "t1", name: "Read", input: { file_path: "C:\\Users\\X\\Proyectos\\mnm-org\\empresa\\metas.md" } }] } }),
    l({ type: "user", timestamp: "2026-12-27T10:00:03Z", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", is_error: true }] } }),
    l({ type: "assistant", uuid: "b", timestamp: "2026-12-27T10:00:04Z", message: { role: "assistant", stop_reason: "end_turn", content: [{ type: "text", text: "Listo" }] } }),
    '{"type":"assis',
  ].join("\n"));
  assert.deepEqual(turnosDe(ls, ORG).map((t) => t.pedido), ["hola"]);
  const { pasos, final } = pasosDe(ls, "manu", ORG);
  assert.deepEqual(pasos.map((p) => [p.tipo, p.texto, p.ruta, p.fallo]), [["penso", "Pensó", undefined, undefined], ["leyo", "Leyó “Metas”", "empresa/metas.md", true]]);
  assert.equal(final?.texto, "Listo");
  assert.equal(enCurso("Leyó metas.md"), "Leyendo metas.md");
});
