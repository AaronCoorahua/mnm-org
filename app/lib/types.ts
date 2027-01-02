import type { EngineId } from "./engines";

export type AgentId = "coordinator" | "sales" | "growth" | "video" | "finance" | "operations" | "product";
export type Status = "running" | "done" | "failed" | "stopped";
export type StepType = "read" | "searched" | "web" | "opened" | "wrote" | "noted" | "checked" | "thought" | "said" | "asked" | "other";

export type Step = { id: string; t: number; agent: AgentId; type: StepType; text: string; /** The same, while it happens. */ now?: string; detail?: string; path?: string; /** The agent it asked for help. */ helper?: string; failed?: boolean };
export type Turn = { request: string; t: number; prompt?: string; steps: Step[]; reply?: string };

export type Job = {
  id: string;
  agent: AgentId;
  team: AgentId[];
  request: string;
  start: number;
  end: number;
  status: Status;
  now?: string;
  reply?: string;
  error?: string;
  files: string[];
  steps: number;
  fromApp: boolean;
  /** It started without anyone asking: because of a routine or because it was due. */
  unattended: boolean;
  /** You already read the reply. */
  seen: boolean;
  /** Which program it worked with. */
  engine: EngineId;
  /** How many tries so far, counting this one, if it was retried on its own. */
  attempt: number;
  /** It was already asked to fix what the check flagged. */
  corrected: boolean;
};
/** A conversation in the side list: what was asked first, and when it was last used. */
export type Past = Pick<Job, "id" | "agent" | "team" | "start" | "status" | "fromApp" | "unattended" | "seen"> & { title: string };
export type JobDetail = Job & { turns: Turn[] };

/** Something the check found. Its id is the same in every language. */
export type Warning = { id: string; text: string };
export type Draft = { file: string; date: string; header: Record<string, string>; body: string; warnings?: Warning[]; /** A later letter to the same customer: only one should go out. */ newer?: string };
/** Something only the owner can do. scripts/org.py puts them in order, and the agents read that same list. */
export type AgendaItem = { kind: "customer" | "task" | "draft"; /** The customer's or the task's number, or the draft's file. */ id: string; title: string; company: string; date: string; /** It can be done today; the rest comes in the next days. */ now: boolean; file: string };
/** Something that happened with a customer. `customer` is their number. */
export type Activity = { id: string; what: string; customer: string; date: string; type: "note" | "email" | "message" | "reply" | "call" | "meeting" | "stage" | "introduction"; who: Person };
export type Customer = { id: string; company: string; tax_id: string; type: string; contact: string; role: string; contact_info: string; origin: string; stage: string; last_contact: string; next_step: string; next_date: string; note: string; priority: string; lost_reason: string; /** What has to be true when the trial ends, which day that is and who decides. */ trial_goal: string; trial_ends: string; trial_decider: string;  profile?: string };
/** An agent, or whoever runs the company: “owner” is the person using the app. */
export type Person = AgentId | "owner";
export type TaskStatus = "todo" | "doing" | "review" | "done";
export type Task = { id: string; title: string; assignee: Person; requester: Person; status: TaskStatus; start: string; due: string; depends_on: string; brief: string; /** Why, from whoever asked for it. */ note: string; /** What happened, from whoever did it. */ result: string; job: string; finished: string; created: string; /** Its date matters: it is not pulled in even if what goes before finishes early. */ fixed: "no" | "yes"; /** The agent says whether the owner has something to decide, read or send. With “no”, internal work closes on its own. */ decide: "yes" | "no"; about: string };
/** Something to be published. scripts/data.py creates and moves its task. */
export type Piece = { id: string; hook: string; date: string; channel: string; series: string; idea: string; source: string; reference: string; published_on: string; result: string; learned: string; task: string;  format: "post" | "video"; status: "planned" | "idea" | "published" | "discarded" };
/** Something an agent wrote down for next time. */
export type Lesson = { id: string; lesson: string; agent: AgentId | "all"; reason: string; date: string; status: "active" | "retired"; who: Person };
/** How the week is going against what we set out to do. `scheduled` are the ones that already have a day. */
export type Pace = { what: string; count: number; goal: number; scheduled: number };
/** Something one left for another: a file, a brief or a text to approve. */
export type Handover = { from: Person; to: Person; what: string; t: number; path?: string; job?: string; task?: string };
export type Org = { /** Your company's name. */ company: string; /** You already told what it does. */ introduced: boolean; /** It has the made-up data on. */ example: boolean; /** The one you chose; nothing until you do. */ language?: string; models: Record<AgentId, string>; tasks: Task[]; content: Piece[]; pace: Pace[]; goal: string; today: string; /** The day you asked to start from, while it has not come. Empty if there is none. */ startsOn?: string; /** In the order it is worth doing. */ agenda: AgendaItem[]; drafts: Draft[]; sent: Draft[]; /** Everything that can be opened today. */ files: string[]; customers: Customer[]; /** Latest first. */ activity: Activity[]; stages: string[]; /** Latest first. */ memory: Lesson[]; /** The dates of what you corrected and nobody has turned into a lesson yet. */ toLearn: string[] };
export type FileInfo = { path: string; date: number };
export type AgentDetail = { /** The built-in instructions. */ base: string; /** The ones the company added. */ own: string; files: FileInfo[] };
/** The folders of what the company sells, and the ones that could be linked. */
export type Projects = { linked: { path: string; name: string; /** Why it cannot be read today. */ reason?: string }[]; nearby: { path: string; name: string }[] };
/** A program that can run the agents, as it stands on this computer. */
export type EngineView = { id: EngineId; installed: boolean; /** Why it cannot be used, even if installed. */ reason?: string; model: string; /** The one the team works with. */ general: boolean; agents: AgentId[] };
