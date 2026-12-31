import { isEngine } from "@/lib/engines";
import { chooseEngineModel, chooseEngine, engines } from "@/lib/server/org";
import { Notice } from "@/lib/server/py";
import { respond } from "@/lib/server/respond";
import { tr } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const GET = () => respond(() => engines());
export const POST = (req: Request) => respond(async () => {
  const { engine, model } = await req.json();
  if (!isEngine(engine)) throw new Notice(tr("errors.unknownEngine"));
  return model === undefined ? chooseEngine(engine) : chooseEngineModel(engine, String(model));
});
