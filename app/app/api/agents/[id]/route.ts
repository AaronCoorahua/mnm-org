import { AGENTS } from "@/lib/agents";
import { changeLesson, agentDetail, saveInstructions, saveModel } from "@/lib/server/org";
import { respond } from "@/lib/server/respond";
import { Notice } from "@/lib/server/py";
import { tr } from "@/lib/i18n";

export const dynamic = "force-dynamic";
type C = { params: Promise<{ id: string }> };
const known = async ({ params }: C) => {
  const { id } = await params;
  if (!AGENTS.some((a) => a.id === id)) throw new Notice(tr("errors.unknownAgent"));
  return id;
};
export const GET = (_: Request, c: C) => respond(async () => agentDetail(await known(c)));
export const PUT = (req: Request, c: C) => respond(async () => {
  const { own, model, lesson, status } = await req.json(), id = await known(c);
  if (lesson !== undefined) return changeLesson(String(lesson), status === "active" ? "active" : "retired");
  return model === undefined ? saveInstructions(id, String(own ?? "")) : saveModel(id, String(model));
});
