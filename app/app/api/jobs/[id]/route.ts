import { respond } from "@/lib/server/respond";
import { Notice } from "@/lib/server/py";
import { detail, stop, hide, markSeen } from "@/lib/server/jobs";
import { tr } from "@/lib/i18n";

export const dynamic = "force-dynamic";
type C = { params: Promise<{ id: string }> };
export const GET = (_: Request, { params }: C) => respond(async () => {
  const d = detail((await params).id);
  if (!d) throw new Notice(tr("errors.noJob"));
  return d;
});
export const PATCH = (req: Request, { params }: C) => respond(async () => {
  const { action } = await req.json(), { id } = await params;
  if (action === "stop") stop(id);
  else if (action === "hide" || action === "show") hide(id, action === "hide");
  else if (action === "seen") markSeen(id);
  else throw new Notice(tr("errors.unknownAction"));
});
