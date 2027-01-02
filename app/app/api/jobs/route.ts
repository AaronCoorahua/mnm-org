import { AGENTS } from "@/lib/agents";
import { resume } from "@/lib/server/plan";
import { recordCorrection } from "@/lib/server/org";
import { respond } from "@/lib/server/respond";
import { Notice } from "@/lib/server/py";
import { launchJob, listJobs, past } from "@/lib/server/jobs";
import { tr } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const GET = (req: Request) => respond(() => { const p = new URL(req.url).searchParams; return p.has("past") ? past(p.get("past")!) : listJobs(); });
export const POST = (req: Request) => respond(async () => {
  const { text, agent, resumeId, correction } = await req.json();
  if (typeof text !== "string") throw new Notice(tr("errors.sayWhat"));
  const who = AGENTS.find((a) => a.id === agent)?.id, next = typeof resumeId === "string" ? resumeId : undefined;
  const id = await launchJob(text, who, next);
  if (next) await resume(next, id);
  if (typeof correction?.file === "string" && correction.note) await recordCorrection("asked", correction.file, tr("changes.asked", { text: String(correction.note).trim() }));
  return { id };
});
