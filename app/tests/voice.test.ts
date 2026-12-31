import assert from "node:assert/strict";
import { test } from "node:test";
import { groqKey, choose, join, cleanUp, clockTimer } from "../lib/voice.ts";

const s = (text: string, more = {}) => ({ text, avg_logprob: -0.2, compression_ratio: 1.3, no_speech_prob: 0.01, ...more });

test("drops what the model makes up when nobody is talking", () => {
  assert.equal(cleanUp({ segments: [s(" Call Ana"), s(" on Thursday.")] }), "Call Ana on Thursday.");
  assert.equal(cleanUp({ segments: [s(" Gracias por ver el video.", { no_speech_prob: 0.9, avg_logprob: -0.8 })] }), "");
  assert.equal(cleanUp({ segments: [s(" Hola."), s(" no no no no no", { compression_ratio: 6 })] }), "Hola.");
  assert.equal(cleanUp({ text: " Hola " }), "Hola");
});

test("what is said follows what is written", () => {
  assert.equal(join("", "Hola"), "Hola");
  assert.equal(join("Para hoy: \n", "llamar"), "Para hoy: llamar");
  assert.equal(join("Para hoy:", "- Llamar\n- Escribir"), "Para hoy:\n\n- Llamar\n- Escribir");
});

test("if tidying up makes up or loses something, what was dictated stays", () => {
  const said = "O sea, quedamos el jueves 7 a las 4, ¿no?, y pagué 60 soles";
  assert.equal(choose(said, "Quedamos el jueves 7 a las 4 y pagué 60 soles.  \n"), "Quedamos el jueves 7 a las 4 y pagué 60 soles.");
  assert.equal(choose(said, "Quedamos el jueves 7 a las 4 y pagué 600 soles."), said);
  assert.equal(choose(said, "Ya."), said);
  assert.equal(choose(said, "Quedamos. ".repeat(20)), said);
  assert.equal(choose("dice hola mundo a todos", "Dice \u00abhola\u00bb a todos."), "Dice “hola” a todos.");
});

test("finds the key under both names and with quotes", () => {
  assert.equal(groqKey("A=1\r\nGROQ_KEY=gsk_1\r\n"), "gsk_1");
  assert.equal(groqKey("GROQ_API_KEY = \"gsk_2\" # mine"), "gsk_2");
  assert.equal(groqKey("# GROQ_KEY=gsk_3\nGROQ_KEY="), undefined);
});

test("time reads as on a clock", () => { assert.equal(clockTimer(0), "0:00"); assert.equal(clockTimer(75.9), "1:15"); });
