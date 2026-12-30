import assert from "node:assert/strict";
import { test } from "node:test";
import { claveGroq, elegir, juntar, limpiar, reloj } from "../lib/voz.ts";

const s = (text: string, mas = {}) => ({ text, avg_logprob: -0.2, compression_ratio: 1.3, no_speech_prob: 0.01, ...mas });

test("quita lo que el modelo inventa cuando nadie habla", () => {
  assert.equal(limpiar({ segments: [s(" Llama a Ana"), s(" el jueves.")] }), "Llama a Ana el jueves.");
  assert.equal(limpiar({ segments: [s(" Gracias por ver el video.", { no_speech_prob: 0.9, avg_logprob: -0.8 })] }), "");
  assert.equal(limpiar({ segments: [s(" Hola."), s(" no no no no no", { compression_ratio: 6 })] }), "Hola.");
  assert.equal(limpiar({ text: " Hola " }), "Hola");
});

test("lo dicho sigue a lo escrito", () => {
  assert.equal(juntar("", "Hola"), "Hola");
  assert.equal(juntar("Para hoy: \n", "llamar"), "Para hoy: llamar");
  assert.equal(juntar("Para hoy:", "- Llamar\n- Escribir"), "Para hoy:\n\n- Llamar\n- Escribir");
});

test("si al ordenar se inventa o se pierde algo, queda lo dictado", () => {
  const dicho = "O sea, quedamos el jueves 7 a las 4, ¿no?, y pagué 60 soles";
  assert.equal(elegir(dicho, "Quedamos el jueves 7 a las 4 y pagué 60 soles.  \n"), "Quedamos el jueves 7 a las 4 y pagué 60 soles.");
  assert.equal(elegir(dicho, "Quedamos el jueves 7 a las 4 y pagué 600 soles."), dicho);
  assert.equal(elegir(dicho, "Ya."), dicho);
  assert.equal(elegir(dicho, "Quedamos. ".repeat(20)), dicho);
  assert.equal(elegir("dice hola mundo a todos", "Dice «hola» a todos."), "Dice “hola” a todos.");
});

test("encuentra la clave con los dos nombres y con comillas", () => {
  assert.equal(claveGroq("A=1\r\nGROQ_KEY=gsk_1\r\n"), "gsk_1");
  assert.equal(claveGroq("GROQ_API_KEY = \"gsk_2\" # mía"), "gsk_2");
  assert.equal(claveGroq("# GROQ_KEY=gsk_3\nGROQ_KEY="), undefined);
});

test("el tiempo se lee como en un reloj", () => { assert.equal(reloj(0), "0:00"); assert.equal(reloj(75.9), "1:15"); });
