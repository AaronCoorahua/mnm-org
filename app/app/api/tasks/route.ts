import { writeTask, org } from "@/lib/server/org";
import { start } from "@/lib/server/plan";
import { wakes } from "@/lib/plan";
import { respond } from "@/lib/server/respond";
import { Notice } from "@/lib/server/py";
import { notify, wake } from "@/lib/server/clock";
import { listens } from "@/lib/server/routines";
import { markSeen } from "@/lib/server/jobs";
import { tr } from "@/lib/i18n";

export const POST = (req: Request) => respond(async () => {
  const { action, id, ids, data } = await req.json();
  if (action === "start" && Array.isArray(ids)) return start(ids.map(String));
  if (action === "add") return { id: await writeTask("add", String(data?.title ?? ""), { ...data, title: undefined }) };
  if (action === "set" || action === "remove") {
    // Approving a task means having read what its agent replied.
    const o = action === "remove" || data?.status === "done" || data?.result?.trim() ? await org() : undefined;
    const t = o?.tasks.find((x) => x.id === String(id));
    const job = action === "remove" || data?.status === "done" ? t?.job : undefined;
    await writeTask(action, String(id), action === "set" ? data : undefined);
    if (job) markSeen(job);
    // What you write in your task may carry a request for someone else: Coordination reads it.
    const fresh = action === "set" && t?.assignee === "owner" && typeof data?.result === "string" && data.result.trim() !== t.result ? data.result.trim() : "";
    const willRead = Boolean(fresh) && listens();
    if (willRead) notify({ where: tr("messages.onTask", { id: t!.id, title: t!.title }), text: fresh });
    else if (data?.status === "done") wake();
    return { willRead, next: o && action === "set" && data?.status === "done" ? wakes(String(id), o.tasks, o.today) : [] };
  }
  throw new Notice(tr("errors.unknownAction"));
});
