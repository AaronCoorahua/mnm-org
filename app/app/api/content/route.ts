import { changePiece, newPiece } from "@/lib/server/org";
import { Notice } from "@/lib/server/py";
import { wake } from "@/lib/server/clock";
import { respond } from "@/lib/server/respond";
import { tr } from "@/lib/i18n";

/** The owner's changes in the calendar. What is accepted, and each piece's task, is up to scripts/data.py. */
export const POST = (req: Request) => respond(async () => {
  const { action, id, data } = await req.json();
  if (action === "add") return { id: await newPiece(String(data?.hook ?? "")) };
  if (action !== "set") throw new Notice(tr("errors.unknownAction"));
  await changePiece(String(id), data ?? {});
  wake();
});
