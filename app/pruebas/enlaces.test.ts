import assert from "node:assert/strict";
import { test } from "node:test";
import { conEnlaces, sinEnlaces, trozos } from "../lib/enlaces.ts";

test("la firma se pega como enlace y nada se cuela en el HTML", () => {
  const t = "A & B <x>\n[Ana | LinkedIn](https://www.linkedin.com/in/ana/)\n+51";
  assert.equal(conEnlaces(t), 'A &amp; B &lt;x&gt;<br><a href="https://www.linkedin.com/in/ana/">Ana | LinkedIn</a><br>+51');
  assert.equal(sinEnlaces(t), "A & B <x>\nAna | LinkedIn: https://www.linkedin.com/in/ana/\n+51");
  assert.deepEqual(trozos("[malo](javascript:alert(1)) y nada más"), [{ texto: "[malo](javascript:alert(1)) y nada más" }]);
});
