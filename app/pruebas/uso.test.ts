import assert from "node:assert/strict";
import { test } from "node:test";
import { alDia, costoDe, juntos, porciento, porGasto, usoDe, vuelve } from "../lib/uso.ts";

const ahora = Date.parse("2026-12-29T07:00:00Z"), H = 3_600_000;
const plan = (extra = {}) => ({ fetchedAtMs: ahora, utilization: { five_hour: { utilization: 10, resets_at: "2026-12-29T11:00:00Z" }, seven_day: { utilization: 40, resets_at: "2026-12-31T20:00:00Z" }, ...extra } });

test("cada respuesta cuesta lo mismo que dice Claude", () => {
  // Tomado de una respuesta real de Opus 5.6.
  assert.equal(costoDe("claude-opus-5-6", { input_tokens: 2, output_tokens: 570, cache_creation_input_tokens: 42793, cache_creation: { ephemeral_1h_input_tokens: 42793 } }).toFixed(6), "0.353752");
  assert.equal(costoDe("claude-sonnet-5-6", { cache_read_input_tokens: 1e6, cache_creation_input_tokens: 1e6 }), 2.6);
  assert.equal(costoDe("claude-opus-5-6", {}), 0);
});

test("reparte el total según lo que costó cada uno y dentro de cada plazo", () => {
  const u = usoDe(plan(), [{ t: ahora - H / 2, costo: 1, quien: "ventas" }, { t: ahora - H / 2, costo: 3 }, { t: ahora - 24 * H, costo: 4, quien: "video" }, { t: ahora - 6 * 24 * H, costo: 99, quien: "growth" }], ahora)!;
  assert.deepEqual(u.cinco.agentes, { ventas: 2.5 });
  assert.deepEqual(u.semana.agentes, { ventas: 5, video: 20 });
  assert.deepEqual([juntos(u.semana), porGasto(u).slice(0, 2)], [25, ["video", "ventas"]]);
});

test("lo que gastó el chat no se le carga a los agentes", () => {
  const u = usoDe(plan({ seven_day_breakdown: { rows: [{ key: "claude_code", percent: 50 }] } }), [{ t: ahora, costo: 1, quien: "ventas" }], ahora)!;
  assert.deepEqual([u.semana.agentes.ventas, u.cinco.agentes.ventas], [20, 10]);
});

test("un plazo que ya se renovó vuelve a cero, y sin datos no inventa", () => {
  const u = usoDe({ ...plan(), utilization: { ...plan().utilization, five_hour: { utilization: 90, resets_at: "2026-12-29T06:00:00Z" } } }, [{ t: ahora, costo: 1, quien: "ventas" }], ahora)!;
  assert.deepEqual(u.cinco, { agentes: {} });
  // Lo guardado al terminar un agente se muestra hasta que el plazo se renueva.
  const guardado = usoDe(plan(), [{ t: ahora, costo: 1, quien: "ventas" }], ahora)!;
  assert.deepEqual([alDia(guardado, ahora + H).cinco.agentes, alDia(guardado, ahora + 5 * H).cinco, alDia(guardado, ahora + 5 * H).semana.agentes], [{ ventas: 10 }, { agentes: {} }, { ventas: 40 }]);
  assert.deepEqual(usoDe(plan({ five_hour: { utilization: 0, resets_at: null } }), [], ahora)!.cinco, { renueva: undefined, agentes: {} });
  assert.deepEqual([usoDe(undefined, []), usoDe({ fetchedAtMs: ahora, utilization: { five_hour: null } }, [])], [null, null]);
});

test("se lee de un vistazo", () => {
  assert.deepEqual([0, 0.04, 2.44, 17.46, 18, 100].map(porciento), ["0%", "<0.1%", "2.4%", "17.5%", "18%", "100%"]);
  const las = (s: string) => new Date(s).getTime();
  assert.equal(vuelve(las("2026-12-29T06:05:00"), las("2026-12-29T01:00:00")), "hoy a las 6:05");
  assert.equal(vuelve(las("2026-12-31T15:00:00"), las("2026-12-29T01:00:00")), "el jueves a las 15:00");
});
