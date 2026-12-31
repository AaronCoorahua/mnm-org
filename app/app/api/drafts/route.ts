import { sign, saveDraft, moveDraft } from "@/lib/server/org";
import { wake } from "@/lib/server/clock";
import { respond } from "@/lib/server/respond";
import { Notice } from "@/lib/server/py";
import { tr } from "@/lib/i18n";

export const POST = (req: Request) => respond(async () => {
  const { action, file, body, subject, signature } = await req.json();
  if (typeof file !== "string") throw new Notice(tr("errors.whichDraft"));
  if (action === "save" && typeof body === "string" && body.trim()) await saveDraft(file, body, typeof subject === "string" ? subject : undefined);
  else if (action === "sent" || action === "discard" || action === "restore") { await moveDraft(action, file); wake(); }
  else if (action === "sign") await sign(file, { name: String(signature?.name ?? ""), phone: String(signature?.phone ?? ""), linkedin: String(signature?.linkedin ?? "") });
  else throw new Notice(tr("errors.emptyDraft"));
});
