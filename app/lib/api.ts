import useSWR, { mutate } from "swr";
import type { Automatic } from "./routines";
import type { Usage } from "./usage";
import type { Activity, Customer, AgentDetail, Lesson, EngineView, Org, Handover, Piece, Projects, Task, Job, JobDetail, Past } from "./types";
import { tr, type Locale } from "./i18n";

/** The app does not answer: it is closed or restarting. */
export class AppOff extends Error { constructor() { super(tr("errors.appOff")); } }
const callApi = (url: string, o?: RequestInit) => fetch(url, o).catch(() => { throw new AppOff(); });

/** The contents of a company file. */
export async function readFile(url: string) {
  const r = await callApi(url);
  if (!r.ok) throw new Error(tr("errors.fileGone"));
  return r.text();
}

/** Asks the app for something and returns the data; if it fails, throws the message the person can read. */
export async function ask<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const r = await callApi(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? tr("errors.failed"));
  return d;
}

/** Turns a recording into text, already tidied up. */
export async function transcribe(audio: Blob): Promise<string> {
  const r = await callApi("/api/voice", { method: "POST", headers: { "Content-Type": audio.type }, body: audio });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? tr("errors.failed"));
  return d.text;
}

const readText = <T,>(url: string) => ask<T>(url);
const pace = (liveRef?: boolean) => (liveRef ? 1500 : 6000);

export const useJobs = () => useSWR<Job[]>("/api/jobs", readText, { refreshInterval: (d) => pace(d?.some((t) => t.status === "running")) });
/** Every conversation, with what was searched for. While the next search arrives, the previous one stays. */
export const usePast = (q: string) => useSWR<Past[]>(`/api/jobs?past=${encodeURIComponent(q)}`, readText, { keepPreviousData: true, refreshInterval: (d) => pace(d?.some((t) => t.status === "running")) });
export const useJob = (id: string) => useSWR<JobDetail>(`/api/jobs/${id}`, readText, { refreshInterval: (d) => pace(d?.status === "running") });
export const useOrg = () => useSWR<Org>("/api/org", readText, { refreshInterval: 20_000 });
export const useAgent = (id: string) => useSWR<AgentDetail>(`/api/agents/${id}`, readText);

export async function changeModel(id: string, model: string) {
  await ask(`/api/agents/${id}`, "PUT", { model });
  await refresh("/api/org", "/api/engines");
}

/** The programs that can run the team. Checking them takes a moment: only requested where they are shown. */
export const useEngines = (yes = true) => useSWR<EngineView[]>(yes ? "/api/engines" : null, readText);
export async function changeEngine(p: { engine: string; model?: string }) {
  await ask("/api/engines", "POST", p);
  await refresh("/api/engines", "/api/org");
}

/** Removes something an agent learned, or brings it back. */
export async function changeLesson(agent: string, lesson: string, status: Lesson["status"]) {
  await ask(`/api/agents/${agent}`, "PUT", { lesson, status });
  await refresh("/api/org");
}

export const useHandovers = () => useSWR<Handover[]>("/api/team", readText, { refreshInterval: 10_000 });

/** How much of the Claude plan the agents used. It only changes when one finishes. */
export const useUsage = () => useSWR<{ usage: Usage | null }>("/api/usage", readText);

export const useAutomatic = () => useSWR<Automatic>("/api/routines", readText, { refreshInterval: 15_000 });

export const useProjects = () => useSWR<Projects>("/api/projects", readText);
export async function changeProjects(action: "link" | "remove", path: string) {
  await ask("/api/projects", "POST", { action, path });
  await refresh("/api/projects");
}

/** The language of the app and of the agents. */
export const changeLanguage = (language: Locale) => ask("/api/language", "PUT", { language });

/** Adds or removes the made-up company. */
export async function changeExample(put: boolean) {
  await ask("/api/org", "POST", { example: put });
  await refresh("/api/org");
}

/** The version of the app that is running. It changes when it is built again. */
export const useVersion = () => useSWR<{ version: string }>("/api/version", readText, { refreshInterval: 20_000 }).data?.version;

export const refresh = (...keys: string[]) => Promise.all(keys.map((c) => mutate((k) => typeof k === "string" && k.startsWith(c))));

export async function launchJob(p: { text: string; agent?: string; resumeId?: string; /** What the person asked to change in a draft, so its writer learns. */ correction?: { file: string; note: string } }) {
  const { id } = await ask<{ id: string }>("/api/jobs", "POST", p);
  await refresh("/api/jobs", ...(p.resumeId ? ["/api/org"] : []));
  return id;
}
export async function changeJob(id: string, action: "stop" | "hide" | "show" | "seen") {
  await ask(`/api/jobs/${id}`, "PATCH", { action });
  await refresh("/api/jobs");
}
export async function writeTask(p: { action: "add" | "set" | "remove"; id?: string; data?: Partial<Task> }) {
  // The plan splitNames changed instantly; if the server rejects it, it goes back to how it was.
  const before = (o?: Org) => (o && p.id ? { ...o, tasks: p.action === "remove" ? o.tasks.filter((t) => t.id !== p.id) : o.tasks.map((t) => (t.id === p.id ? { ...t, ...p.data } : t)) } : o);
  void mutate<Org>("/api/org", before, { revalidate: false });
  try { return await ask<{ id?: string; next?: Task[]; willRead?: boolean }>("/api/tasks", "POST", p); } finally { await refresh("/api/org", ...(p.data?.status === "done" ? ["/api/jobs"] : [])); }
}
export async function startTasks(ids: string[]) {
  const r = await ask<{ started: string[]; notice?: string }>("/api/tasks", "POST", { action: "start", ids });
  await refresh("/api/org", "/api/jobs", "/api/team");
  return r;
}
export async function changeDraft(p: { action: "sent" | "discard" | "restore" | "save" | "sign"; file: string; body?: string; subject?: string; signature?: Record<"name" | "phone" | "linkedin", string> }) {
  await ask("/api/drafts", "POST", p);
  await refresh("/api/org");
}
export async function changeAutomatic(p: object) {
  const r = await ask<{ id?: string }>("/api/routines", "POST", p);
  await refresh("/api/routines", "/api/jobs");
  return r;
}
export async function writePiece(p: { action: "add" | "set"; id?: string; data: Partial<Piece> }) {
  await ask("/api/content", "POST", p);
  await refresh("/api/org");
}
export async function writeCustomer(p: { action: "add" | "set" | "record" | "erase"; id?: string; data?: Partial<Customer> | Partial<Activity> }) {
  const before = (o?: Org) => (o && p.action === "set" ? { ...o, customers: o.customers.map((a) => (a.id === p.id ? { ...a, ...(p.data as Partial<Customer>) } : a)) } : o);
  void mutate<Org>("/api/org", before, { revalidate: false });
  try { return await ask<{ id?: string; willRead?: boolean }>("/api/customers", "POST", p); } finally { await refresh("/api/org"); }
}
