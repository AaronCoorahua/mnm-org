import { hasText, tr, type Key } from "./i18n.ts";
import type { AgentId, Person } from "./types";

export type Command = { id: string; agent: AgentId; readonly label: string; readonly hint: string; required?: boolean; /** It has its own place in Today: it is not offered among the things to ask for. */ ofToday?: boolean };
export type AgentInfo = { id: AgentId; readonly name: string; readonly phrase: string; color: string; folders: string[] };

/** What people read of each one is in app/locales, by its id. */
const agentInfo = (id: AgentId, color: string, folders: string[]): AgentInfo => ({ id, color, folders, get name() { return tr(`agents.${id}.name`); }, get phrase() { return tr(`agents.${id}.phrase`); } });
const make = (id: string, agent: AgentId, o: Pick<Command, "required" | "ofToday"> = {}): Command => ({ id, agent, ...o, get label() { return tr(`commands.${id}.label` as Key); }, get hint() { const k = `commands.${id}.hint`; return hasText(k) ? tr(k) : ""; } });

export const AGENTS: AgentInfo[] = [
  agentInfo("coordinator", "#71717A", ["company", "weeks"]),
  agentInfo("sales", "#F04438", ["sales"]),
  agentInfo("growth", "#FB6514", ["growth"]),
  agentInfo("video", "#7A5AF8", ["videos"]),
  agentInfo("finance", "#12B76A", ["finance"]),
  agentInfo("operations", "#2E90FA", ["operations"]),
  agentInfo("product", "#EE46BC", ["product"]),
];

/** What each one hands to another. It is written the same in CLAUDE.md, which is what the agents read. */
export const AGREEMENTS: { from: Person; to: Person; readonly what: string }[] = ([
  ["owner", "coordinator"], ["coordinator", "sales"], ["coordinator", "growth"],
  ["coordinator", "finance"], ["sales", "growth"], ["sales", "product"],
  ["sales", "operations"], ["growth", "video"], ["growth", "sales"],
  ["operations", "product"], ["product", "finance"], ["finance", "coordinator"],
  ["sales", "owner"], ["growth", "owner"], ["video", "owner"],
] as [Person, Person][]).map(([from, to]) => ({ from, to, get what() { return tr(`agreements.${from}_${to}` as Key); } }));

export const COMMANDS: Command[] = [
  make("today", "coordinator", { ofToday: true }),
  make("wrap-up", "coordinator", { ofToday: true }),
  make("dispatch", "coordinator", { ofToday: true }),
  make("check-in", "coordinator", { ofToday: true }),
  make("learn", "coordinator", { ofToday: true }),
  make("start", "coordinator", { required: true, ofToday: true }),
  make("plan", "coordinator", { required: true }),
  make("incoming", "sales", { required: true }),
  make("prospect", "sales"),
  make("outreach", "sales"),
  make("email", "sales", { required: true }),
  make("calendar", "growth"),
  make("content", "growth"),
  make("radar", "growth"),
  make("competitors", "growth"),
  make("video", "video", { required: true }),
  make("meeting", "sales", { required: true }),
  make("follow-up", "sales"),
  make("finance", "finance"),
  make("support", "operations", { required: true }),
  make("product", "product"),
  make("week", "coordinator"),
];

export const agent = (id: string) => AGENTS.find((a) => a.id === id) ?? AGENTS[0];
/** Like `agent`, but it works for you too. */
export const person = (id: Person) => (id === "owner" ? { id, name: tr("agents.owner.name"), phrase: tr("agents.owner.phrase"), color: "var(--foreground)" } : agent(id));
export const PEOPLE: Person[] = ["owner", ...AGENTS.map((a) => a.id)];
export const command = (id: string) => COMMANDS.find((c) => c.id === id);
/** “/email Ana, to thank her” becomes the command and what was typed. */
export function splitCommand(text: string) {
  const m = /^\/([a-z]+(?:-[a-z]+)*)\b\s*([\s\S]*)$/.exec(text.trim());
  const c = m && command(m[1]);
  return c ? { command: c, rest: m[2].trim() } : { command: undefined, rest: text.trim() };
}
