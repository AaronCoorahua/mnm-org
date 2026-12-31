import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { asRule, within, permissionsOf, whyNot } from "../lib/server/permissions.ts";

const home = path.resolve("/home/ana"), at = (...p: string[]) => path.join(home, ...p);
const org = at("work", "mnm-org");

test("writes paths the way the rules of Claude want them", () => {
  assert.equal(asRule("C:\\My things\\my-app"), "//c/My things/my-app");
  assert.equal(asRule("/home/ana/my-app"), "//home/ana/my-app");
});

test("knows whether a folder is inside another, without mixing up similar names", () => {
  assert.ok(within(org, org) && within(org, path.join(org, "app")) && within(org, path.join(org, "..odd")));
  assert.ok(!within(org, `${org}-old`) && !within(org, at("work")));
});

test("links a project and nothing beyond it", () => {
  assert.equal(whyNot(at("work", "my-app"), org, home, true), undefined);
  assert.equal(whyNot(at("work", "no-git"), org, home, false), undefined);
  assert.match(whyNot(org, org, home, true)!, /MNM Org/);
  assert.match(whyNot(path.join(org, "sales"), org, home, false)!, /MNM Org/);
  for (const everything of [home, path.dirname(home), path.parse(home).root]) assert.match(whyNot(everything, org, home, true)!, /your computer/);
  assert.match(whyNot(at("work"), org, home, false)!, /more than your project/);
  assert.match(whyNot(at("work", "app (1)"), org, home, true)!, /parentheses/);
});

test("lets them read the project, not its keys, and does not let them change it", () => {
  const app = at("work", "my-app"), p = permissionsOf(app, org), r = asRule(app);
  assert.deepEqual(p.allow, [`Read(${r}/**)`]);
  assert.ok(p.deny.includes(`Read(${r}/**/.env)`) && p.deny.includes(`Read(${r}/**/.git/**)`) && p.deny.includes(`Edit(${r}/**)`));
  assert.ok(p.notLoaded.includes(`${app.replace(/\\/g, "/")}/**/CLAUDE.md`));
});

test("if MNM Org is inside the project, the agents keep working in their own place", () => {
  const p = permissionsOf(at("work"), org);
  assert.ok(!p.deny.some((n) => n.startsWith("Edit")));
  assert.ok(p.notLoaded.every((n) => !n.includes("**/CLAUDE.md")));
});
