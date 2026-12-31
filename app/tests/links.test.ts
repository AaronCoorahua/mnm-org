import assert from "node:assert/strict";
import { test } from "node:test";
import { withLinks, withoutLinks, chunks } from "../lib/links.ts";

test("the signature is pasted as a link and nothing slips into the HTML", () => {
  const t = "A & B <x>\n[Ana | LinkedIn](https://www.linkedin.com/in/ana/)\n+51";
  assert.equal(withLinks(t), 'A &amp; B &lt;x&gt;<br><a href="https://www.linkedin.com/in/ana/">Ana | LinkedIn</a><br>+51');
  assert.equal(withoutLinks(t), "A & B <x>\nAna | LinkedIn: https://www.linkedin.com/in/ana/\n+51");
  assert.deepEqual(chunks("[bad](javascript:alert(1)) and nothing else"), [{ text: "[bad](javascript:alert(1)) and nothing else" }]);
});
