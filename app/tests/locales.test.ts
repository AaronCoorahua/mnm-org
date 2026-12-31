import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { after, test } from "node:test";
import { IntlMessageFormat } from "intl-messageformat";
import ts from "typescript";
import { LOCALES, dateText, isLocale, setLocale, timeText, tr } from "../lib/i18n.ts";
import { humanRequest } from "../lib/phrases.ts";
import { whenItRuns } from "../lib/routines.ts";

const DIR = path.join(import.meta.dirname, "..", "locales"), langs = readdirSync(DIR);
const read = (lang: string, file: string) => JSON.parse(readFileSync(path.join(DIR, lang, file), "utf8"));
const texts = (x: unknown, at = ""): [string, string][] => (typeof x === "string" ? [[at, x]] : x && typeof x === "object" ? Object.entries(x).flatMap(([k, v]) => texts(v, at ? `${at}.${k}` : k)) : []);

type Part = { value?: string; type: number; options?: Record<string, { value: Part[] }>; children?: Part[] };
/** The values and tags a message expects. 1 to 6 are arguments, 8 a tag: see @formatjs/icu-messageformat-parser. */
const needs = (ps: Part[]): string[] => ps.flatMap((p) => [...(p.type >= 1 && p.type <= 6 ? [p.value!] : p.type === 8 ? [`<${p.value}>`] : []), ...Object.values(p.options ?? {}).flatMap((o) => needs(o.value)), ...needs(p.children ?? [])]);
const args = (text: string, tag: string) => [...new Set(needs(new IntlMessageFormat(text, tag).getAst() as Part[]))].sort();

test("every folder in locales is a language of the app, and the other way around", () => {
  assert.deepEqual(langs.sort(), Object.keys(LOCALES).sort());
  assert.ok(langs.every(isLocale) && !isLocale("toString"));
});

test("every language has the same texts, with the same values inside", () => {
  const en = new Map(texts(read("en", "app.json"))), cli = new Map(texts(read("en", "cli.json")));
  for (const lang of langs) {
    const own = new Map(texts(read(lang, "app.json"))), ownCli = new Map(texts(read(lang, "cli.json")));
    assert.deepEqual([...own.keys()].sort(), [...en.keys()].sort(), lang);
    assert.deepEqual([...ownCli.keys()].sort(), [...cli.keys()].sort(), lang);
    for (const [k, t] of own) assert.deepEqual(args(t, lang), args(en.get(k)!, "en"), `${lang}: ${k}`);
    const braces = (t: string) => [...new Set(t.match(/\{\w+\}/g))].sort(); // The scripts only put values in place.
    for (const [k, t] of ownCli) assert.deepEqual(braces(t), braces(cli.get(k)!), `${lang}: ${k}`);
    assert.deepEqual(Object.keys(read(lang, "style.json")).sort(), Object.keys(read("en", "style.json")).sort());
  }
});

test("no angle quotes, arrows, middle dots or long dashes in what a person reads", () => {
  for (const lang of langs) for (const f of ["app.json", "cli.json"]) for (const [k, t] of texts(read(lang, f))) assert.doesNotMatch(t, /[\u00ab\u00bb\u00b7\u2022\u2192\u2014]/, `${lang}/${f}: ${k}`);
});

test("the same function speaks the chosen language", () => {
  after(() => setLocale("en"));
  setLocale("es");
  assert.equal(humanRequest("/email Ana"), "Escribir un correo: Ana");
  assert.equal(whenItRuns([1, 2, 3, 4, 5]), "De lunes a viernes");
  assert.equal(dateText("2027-01-05", { day: "numeric", month: "long" }), "5 de enero");
  assert.equal(timeText("07:30"), "07:30");
  assert.equal(tr("time.today"), "Hoy");
});

/** Names and paths that are the same in every language. */
const SAME = new Set(["MNM Org", "../my-app"]);
const SHOWN = /^(name|hint|label|title|alt|placeholder|text|aria-label)$/;

test("no screen has a text written in the code: it goes in locales", () => {
  const app = path.join(import.meta.dirname, ".."), found: string[] = [];
  for (const dir of ["app", "components"]) for (const file of readdirSync(path.join(app, dir), { recursive: true }).map(String).filter((f) => f.endsWith(".tsx"))) {
    const source = ts.createSourceFile(file, readFileSync(path.join(app, dir, file), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const look = (n: ts.Node) => {
      const text = ts.isJsxText(n) ? n.text.trim() : ts.isJsxAttribute(n) && n.initializer && ts.isStringLiteral(n.initializer) && SHOWN.test(n.name.getText()) ? n.initializer.text : "";
      if (/\p{L}{2}/u.test(text) && !SAME.has(text)) found.push(`${dir}/${file}: ${text}`);
      ts.forEachChild(n, look);
    };
    look(source);
  }
  assert.deepEqual(found, []);
});
