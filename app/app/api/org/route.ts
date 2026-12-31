import { example } from "@/lib/server/org";
import { upToDate } from "@/lib/server/plan";
import { Notice } from "@/lib/server/py";
import { respond } from "@/lib/server/respond";
import { tr } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const GET = () => respond(upToDate);
/** Adds or removes the made-up company you can explore the app with. */
export const POST = (req: Request) => respond(async () => {
  const { example: put } = await req.json();
  if (typeof put !== "boolean") throw new Notice(tr("errors.unknownAction"));
  await example(put);
});
