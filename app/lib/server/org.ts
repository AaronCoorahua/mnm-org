import "server-only";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { agent } from "../agents";
import { whatChanged } from "../changes";
import { LISTS } from "../lists";
import type { Activity, Lesson, Customer, AgentDetail, FileInfo, Org, Piece, Task } from "../types";
import { FOLDERS, ORG, visibleFile } from "./paths";
import { Notice, saveHistory, py } from "./py";
import { saveModel as putModel, saveEngineModel, saveEngine, saveOwn, instructions, models } from "./settings";
import type { EngineId } from "../engines";
import { tr } from "../i18n";

export { engines } from "./settings";

const profileLink = (company: string) => {
  const cleaned = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const dir = path.join(ORG, "sales", "profiles");
  const wanted = cleaned(company);
  const n = existsSync(dir) ? readdirSync(dir).find((f) => f.endsWith(".md") && (wanted === f.slice(0, -3) || wanted.startsWith(`${f.slice(0, -3)}-`) || f.startsWith(`${wanted}-`))) : undefined;
  return n && `sales/profiles/${n}`;
};

export async function org(): Promise<Org> {
  const d: Org = JSON.parse(await py("all"));
  return { ...d, models: models(), files: [...Object.keys(LISTS), ...FOLDERS.flatMap(inFolder).map((a) => a.path)], customers: d.customers.map((x) => ({ ...x, profile: profileLink(x.company) })) };
}

/** A change made by the person: it is saved and goes into the history. */
async function change(what: string, ...args: string[]) { const r = await py(...args); saveHistory(what); return r.trim(); }

export const moveDraft = (action: "sent" | "discard" | "restore", file: string) => change(`${action} ${file}`, action, file);
export const sign = (file: string, f: { name: string; phone: string; linkedin: string }) => change("Signature", "sign", file, f.name, f.phone, f.linkedin);
export const example = (put: boolean) => change(put ? "Example" : "No example", "example", ...(put ? [] : ["remove"]));
/** Writes to the plan. scripts/data.py checks the rules (dates, who, what goes before). */
export function writeTask(order: "add" | "set" | "remove", first: string, data: Partial<Task> = {}) {
  return change(`Plan: ${order} ${first}`, order, "tasks", first, ...options(data));
}
const options = (data: object) => Object.entries(data).flatMap(([k, v]) => (v === undefined || k === "id" || k === "profile" ? [] : [`--${k}`, String(v)]));
export const changeCustomer = (id: string, data: Partial<Customer>) => change(`Customer ${id}: ${Object.keys(data).join(", ")}`, "set", "customers", id, ...options(data));
export const newCustomer = (company: string) => change(`New customer: ${company}`, "add", "customers", company);
export const record = (a: Pick<Activity, "what" | "customer" | "type"> & { date?: string }) => change(`Note on customer ${a.customer}`, "add", "activity", a.what, "--customer", a.customer, "--type", a.type, ...(a.date ? ["--date", a.date] : []));
export const changePiece = (id: string, data: Partial<Piece>) => change(`Content ${id}: ${Object.keys(data).join(", ")}`, "set", "content", id, ...options(data));
export const newPiece = (hook: string) => change(`Idea: ${hook}`, "add", "content", hook, "--status", "idea");
export const deleteNote = (id: string) => change(`Note ${id} removed`, "remove", "activity", id);

/** Changes a draft's subject and text; the rest of the header stays as it was. */
export async function saveDraft(file: string, body: string, subject?: string) {
  const v = path.basename(file) === file && file.endsWith(".md") ? visibleFile(`drafts/${file}`) : null;
  if (!v) throw new Notice(tr("errors.draftGone"));
  const current = readFileSync(v.full, "utf8").replace(/^\uFEFF/, "");
  let header = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(current)?.[0] ?? "";
  if (subject !== undefined) header = header.replace(/^subject:.*$/m, () => `subject: ${subject.replace(/\s+/g, " ").trim()}`);
  writeFileSync(v.full, `${header}\n${body.trim()}\n`);
  saveHistory(`Edited ${file}`);
  const from = (header: string) => /^subject:(.*)$/m.exec(header)?.[1].trim(), before = /^(---\r?\n[\s\S]*?\r?\n---\r?\n)?([\s\S]*)$/.exec(current)!;
  const what = whatChanged([from(before[1] ?? ""), before[2]].join("\n"), [from(header), body].join("\n"));
  if (what) await recordCorrection("edited", file, what);
}
/** What the person changed in an agent's work, so it learns. If it cannot be logged, their change is saved all the same. */
export const recordCorrection = (type: "edited" | "asked", file: string, what: string) => py("add", "corrections", what, "--type", type, "--file", file).catch((e) => console.error("correction:", e));
/** Only removed or brought back: what the agents learn is written by them. */
export const changeLesson = (id: string, status: Lesson["status"]) => change(`Lesson ${id}: ${status}`, "set", "memory", id, "--status", status);

/** What can be opened in a folder and the ones inside. */
function inFolder(dir: string): FileInfo[] {
  if (!existsSync(path.join(ORG, dir))) return [];
  return readdirSync(path.join(ORG, dir), { withFileTypes: true }).flatMap((e) => {
    const filePath = `${dir}/${e.name}`;
    return e.isDirectory() ? inFolder(filePath) : visibleFile(filePath) ? [{ path: filePath, date: statSync(path.join(ORG, filePath)).mtimeMs }] : [];
  });
}

export function agentDetail(id: string): AgentDetail {
  const lists = Object.entries(LISTS).filter(([, l]) => l.from === id).map(([filePath]) => ({ path: filePath, date: 0 }));
  const files = agent(id).folders.flatMap(inFolder);
  return { ...instructions(id), files: [...lists, ...files.sort((a, b) => b.date - a.date)] };
}

export async function saveModel(id: string, model: string) {
  await putModel(id, model);
  saveHistory(`Model of ${id}: ${model}`);
}
export async function chooseEngine(m: EngineId) {
  await saveEngine(m);
  saveHistory(`The team runs on ${m}`);
}
export function chooseEngineModel(m: EngineId, model: string) {
  saveEngineModel(m, model);
  saveHistory(`Model of ${m}: ${model || "its default"}`);
}

export function saveInstructions(id: string, text: string) {
  saveOwn(id, text);
  saveHistory(`Instructions of ${id}`);
}
