import "server-only";
import { AGENTS } from "../agents";
import { tr } from "../i18n";
import { fileName } from "../phrases";
import { owner, withoutRepeats } from "../plan";
import type { Handover, Person } from "../types";
import { org } from "./org";
import { detail, listJobs } from "./jobs";

/** What they really handed each other, taken from what each one read and wrote. None of this is told by the agents. */
export async function handovers(): Promise<Handover[]> {
  const ps: Handover[] = [];
  for (const { id } of listJobs()) for (const turn of detail(id)?.turns ?? []) for (const p of turn.steps) {
    if (p.failed) continue;
    const base = { t: p.t, job: id };
    if (AGENTS.some((a) => a.id === p.helper)) ps.push({ ...base, from: p.agent, to: p.helper as Person, what: tr("handovers.anAssignment") });
    if (!p.path || (p.type !== "read" && p.type !== "wrote")) continue;
    const video = p.agent === "video" && p.type === "wrote" && /^videos\/([\w-]+)\/index\.html$/.exec(p.path)?.[1];
    if (video) { ps.push({ ...base, from: "video", to: "owner", what: tr("handovers.video", { name: video.replace(/-/g, " ") }) }); continue; }
    const from = owner(p.path), what = fileName(p.path);
    if (p.type === "wrote" && p.path.startsWith("drafts/")) ps.push({ ...base, from: p.agent, to: "owner", what, path: p.path });
    else if (from && from !== p.agent) ps.push({ ...base, ...(p.type === "read" ? { from: from, to: p.agent } : { from: p.agent, to: from }), what, path: p.path });
  }
  const { tasks } = await org();
  for (const t of tasks) if (t.requester !== t.assignee) ps.push({ from: t.requester, to: t.assignee, what: t.title, t: Date.parse(t.created) || Date.parse(t.start), task: t.id });
  return withoutRepeats(ps).slice(0, 300);
}
