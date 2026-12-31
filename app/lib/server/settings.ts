import "server-only";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { AGENTS } from "../agents";
import { MODELS } from "../models";
import { ENGINES, isEngine, validModel, engine, type EngineId } from "../engines";
import type { AgentId, EngineView } from "../types";
import { HOW_TO_WORK, splitFrontMatter } from "./assignment";
import { installedEngines, whyUnusable } from "./engines";
import { Notice, learned } from "./py";
import { languageName } from "./language";
import { ORG } from "./paths";
import { tr } from "../i18n";

// What each company changes about its agents lives in company/. The cards in .claude/agents belong to the program and update with git pull: here they are only read.
const CHOICES = path.join(ORG, "company", "models.json");
const ownPath = (id: string) => path.join(ORG, "company", "agents", `${id}.md`);

const card = (id: string) => splitFrontMatter(readFileSync(id === "coordinator" ? path.join(ORG, "CLAUDE.md") : path.join(ORG, ".claude", "agents", `${id}.md`), "utf8"));
const builtIn = (id: string) => card(id).data.model ?? "claude-sonnet-5-6";
function choices(): Record<string, string> { try { return JSON.parse(readFileSync(CHOICES, "utf8")) ?? {}; } catch { return {}; } }

// In that file, per agent: a Claude model or the name of another program. Under `all`, what the team works with. Under a program's name, which model it uses.
const isClaude = (m: string) => MODELS.some((x) => x.id === m);
export const modelOf = (id: string) => { const m = choices()[id]; return m && isClaude(m) ? m : builtIn(id); };
/** What each one uses: its Claude model or the name of another program. */
export const models = () => Object.fromEntries(AGENTS.map((a) => { const m = engineOf(a.id); return [a.id, m === "claude" ? modelOf(a.id) : m]; })) as Record<AgentId, string>;
/** What the team works with when nobody chose otherwise for an agent. Without a choice it is Claude; if it is missing and there is another, that one. */
export function teamEngine(): EngineId {
  const m = choices().all;
  if (isEngine(m)) return m;
  const existing = installedEngines();
  return existing.includes("claude") ? "claude" : existing[0] ?? "claude";
}
export function engineOf(id: string): EngineId { const m = choices()[id]; return isEngine(m) ? m : m && isClaude(m) ? "claude" : teamEngine(); }
export const engineModel = (m: EngineId) => { const x = choices()[m]; return x && validModel(x) ? x : undefined; };

function saveChoices(change: Record<string, string | undefined>) {
  writeFileSync(CHOICES, `${JSON.stringify(Object.fromEntries(Object.entries({ ...choices(), ...change }).filter(([, v]) => v)), null, 2)}\n`);
}
const verify = async (m: EngineId) => { const bad = await whyUnusable(m); if (bad) throw new Notice(bad); };
/** What an agent works with: a Claude model, another program or, when empty, the same as the team. */
export async function saveModel(id: string, model: string) {
  if (isEngine(model) && model !== "claude") await verify(model);
  else if (model && !isClaude(model)) throw new Notice(tr("errors.unknownModel"));
  // Choosing the built-in one is not choosing: that way, if a new version changes it, it arrives too.
  const general = teamEngine();
  saveChoices({ [id]: model === general || (model === builtIn(id) && general === "claude") ? undefined : model });
}
export async function saveEngine(m: EngineId) { await verify(m); saveChoices({ all: m }); }
export function saveEngineModel(m: EngineId, model: string) {
  const x = model.trim();
  if (m === "claude") throw new Notice(tr("errors.claudePerAgent"));
  if (x && !validModel(x)) throw new Notice(tr("errors.modelShape", { example: engine(m).example }));
  saveChoices({ [m]: x });
}
export async function engines(): Promise<EngineView[]> {
  const existing = installedEngines(), general = teamEngine();
  return Promise.all(ENGINES.map(async (m) => ({ id: m.id, installed: existing.includes(m.id), reason: existing.includes(m.id) ? await whyUnusable(m.id) : undefined, model: engineModel(m.id) ?? "", general: m.id === general, agents: AGENTS.filter((a) => engineOf(a.id) === m.id).map((a) => a.id) })));
}

/** The instructions an agent comes with and the ones the company added. */
export const instructions = (id: string) => ({ base: card(id).body, own: existsSync(ownPath(id)) ? readFileSync(ownPath(id), "utf8").trim() : "" });
export function saveOwn(id: string, text: string) {
  const t = text.trim();
  if (t.length > 8000) throw new Notice(tr("errors.instructionsTooLong"));
  if (!t) return rmSync(ownPath(id), { force: true });
  mkdirSync(path.dirname(ownPath(id)), { recursive: true });
  writeFileSync(ownPath(id), `${t}\n`);
}

/** What is added to an agent's instructions on launch: where the project is, what the company asks of it and what it learned. The full path goes here, because a light model does not get to look for it on its own. */
const extra = (id: string, folders: string[], lessonsByAgent = learned()) => {
  const { own } = instructions(id), lessons = lessonsByAgent[id] ?? [];
  return [
    `## Language\nAnswer the person in ${languageName()}, and write in ${languageName()} everything they or their customers will read. Commands, file names, tables, columns and values stay in English.`,
    folders.length && `## This company's project\nWhat we sell is in ${folders.map((c) => `\`${c}\``).join(", ")}. When you need to know what it does, how it is used or whether something exists already, look there before saying you don't know: first its README and its docs/, then the code. It is read only. The \`app/\` folder where you are is the MNM Org program, not what we sell.`,
    own && `## What this company asks for\nIf it clashes with your instructions, this wins. The rules in CLAUDE.md still apply.\n\n${own}`,
    lessons.length && `## What you learned working here\nIt comes from what the owner corrected and from what worked. Follow it, unless it clashes with the rules in CLAUDE.md or with what this company asks for.\n${lessons.map((l) => `- ${l}`).join("\n")}`,
  ].filter(Boolean).join("\n\n");
};
/** Coordination's, which has no card: it goes along with the request. */
export const coordinatorExtra = (folders: string[]) => extra("coordinator", folders);
/** The agents that work differently from their card, as `claude --agents` reads them. It beats the card, also when another agent calls that one. */
export function customized(folders: string[]): string | undefined {
  const lessonsByAgent = learned();
  const existing = AGENTS.filter((a) => a.id !== "coordinator").flatMap(({ id }) => {
    const { data, body } = card(id), more = extra(id, folders, lessonsByAgent), model = modelOf(id);
    if (!more && model === data.model) return [];
    return [[id, { description: data.description, tools: data.tools.split(/, */), model, prompt: [body, more].filter(Boolean).join("\n\n") }]];
  });
  return existing.length ? JSON.stringify(Object.fromEntries(existing)) : undefined;
}
/** Everything a program other than Claude needs to know before the request: Claude reads it from its own files. */
export function rulesFor(id: string, folders: string[]): string {
  const local = path.join(ORG, "CLAUDE.local.md");
  return [card("coordinator").body, existsSync(local) && readFileSync(local, "utf8").trim(), HOW_TO_WORK, id === "coordinator" ? "# You are Coordination" : `# You are ${AGENTS.find((a) => a.id === id)!.name} (\`${id}\`)\n\n${card(id).body}`, extra(id, folders)].filter(Boolean).join("\n\n");
}
