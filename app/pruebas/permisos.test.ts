import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { comoRegla, dentro, permisosDe, porQueNo } from "../lib/servidor/permisos.ts";

const casa = path.resolve("/casa/ana"), en = (...p: string[]) => path.join(casa, ...p);
const org = en("trabajo", "mnm-org");

test("escribe las rutas como las piden las reglas de Claude", () => {
  assert.equal(comoRegla("C:\\Mis cosas\\mi-app"), "//c/Mis cosas/mi-app");
  assert.equal(comoRegla("/home/ana/mi-app"), "//home/ana/mi-app");
});

test("sabe si una carpeta está dentro de otra, sin confundir nombres parecidos", () => {
  assert.ok(dentro(org, org) && dentro(org, path.join(org, "app")) && dentro(org, path.join(org, "..raro")));
  assert.ok(!dentro(org, `${org}-viejo`) && !dentro(org, en("trabajo")));
});

test("enlaza un proyecto y no lo que tiene de más", () => {
  assert.equal(porQueNo(en("trabajo", "mi-app"), org, casa, true), undefined);
  assert.equal(porQueNo(en("trabajo", "sin-git"), org, casa, false), undefined);
  assert.match(porQueNo(org, org, casa, true)!, /MNM Org/);
  assert.match(porQueNo(path.join(org, "ventas"), org, casa, false)!, /MNM Org/);
  for (const todo of [casa, path.dirname(casa), path.parse(casa).root]) assert.match(porQueNo(todo, org, casa, true)!, /tu computadora/);
  assert.match(porQueNo(en("trabajo"), org, casa, false)!, /más cosas/);
  assert.match(porQueNo(en("trabajo", "app (1)"), org, casa, true)!, /paréntesis/);
});

test("deja leer el proyecto, no sus claves, y no deja cambiarlo", () => {
  const app = en("trabajo", "mi-app"), p = permisosDe(app, org), r = comoRegla(app);
  assert.deepEqual(p.permitir, [`Read(${r}/**)`]);
  assert.ok(p.negar.includes(`Read(${r}/**/.env)`) && p.negar.includes(`Read(${r}/**/.git/**)`) && p.negar.includes(`Edit(${r}/**)`));
  assert.ok(p.sinCargar.includes(`${app.replace(/\\/g, "/")}/**/CLAUDE.md`));
});

test("si MNM Org está dentro del proyecto, los agentes siguen trabajando en lo suyo", () => {
  const p = permisosDe(en("trabajo"), org);
  assert.ok(!p.negar.some((n) => n.startsWith("Edit")));
  assert.ok(p.sinCargar.every((n) => !n.includes("**/CLAUDE.md")));
});
