import assert from "node:assert/strict";
import { test } from "node:test";
import { neglect, sortRows, lastContact } from "../lib/customers.ts";
import type { Activity, Customer } from "../lib/types";

const ag = (id: string, x: Partial<Customer> = {}) => ({ id, company: id, stage: "talking", next_step: "Call", next_date: "2027-01-05", last_contact: "", priority: "medium", ...x }) as Customer;
const act = (customer: string, type: Activity["type"], date: string) => ({ id: date, customer: customer, type: type, date: date, what: "x", who: "owner" }) as Activity;

test("a note of ours does not count as contact; a call does", () => {
  assert.equal(lastContact(ag("1", { last_contact: "2026-12-01" }), [act("1", "note", "2026-12-20"), act("2", "call", "2026-12-22")]), "2026-12-01");
  assert.equal(lastContact(ag("1"), [act("1", "call", "2026-12-10"), act("1", "email", "2026-12-18")]), "2026-12-18");
});

test("warns when a customer may be lost", () => {
  const today = "2027-01-04";
  assert.equal(neglect(ag("1"), [], today), undefined);
  assert.equal(neglect(ag("1", { next_step: "" }), [], today), "No next step");
  assert.equal(neglect(ag("1", { next_date: "2027-01-03" }), [], today), "The date has passed");
  assert.equal(neglect(ag("1"), [act("1", "email", "2026-12-15")], today), "20 days without a word");
  assert.equal(neglect(ag("1", { stage: "lost", next_step: "" }), [], today), undefined);
});

test("first what is due sooner, then what has no date and the closed ones at the end", () => {
  const o = { stages: ["to_contact", "talking", "lost"], activity: [], customers: [ag("closed", { stage: "lost", next_date: "2026-01-01" }), ag("undated", { next_date: "" }), ag("b", { next_date: "2027-01-09" }), ag("a")] };
  assert.deepEqual(sortRows(o, "date").map((a) => a.id), ["a", "b", "undated", "closed"]);
  assert.deepEqual(sortRows(o, "date", true).map((a) => a.id), ["b", "a", "undated", "closed"]);
});
