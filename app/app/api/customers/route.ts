import { record, deleteNote, changeCustomer, newCustomer } from "@/lib/server/org";
import { respond } from "@/lib/server/respond";
import { notify } from "@/lib/server/clock";
import { listens } from "@/lib/server/routines";
import { Notice } from "@/lib/server/py";
import { tr } from "@/lib/i18n";
import { valueText } from "@/lib/phrases";

/** The owner's changes to their customers. scripts/data.py checks what is accepted. */
export const POST = (req: Request) => respond(async () => {
  const { action, id, data } = await req.json();
  if (action === "add") return { id: await newCustomer(String(data?.company ?? "")) };
  if (action === "set") return void (await changeCustomer(String(id), data ?? {}));
  if (action === "record") {
    const what = String(data?.what ?? ""), note = await record({ customer: String(id), what, type: data?.type ?? "note", date: data?.date && String(data.date) });
    // With a date, it is something that was removed and is coming back: it was already read.
    const willRead = !data?.date && listens();
    if (willRead) notify({ where: tr("messages.onCustomer", { id: String(id), note, type: valueText("type", data?.type ?? "note").toLowerCase() }), text: what });
    return { id: note, willRead };
  }
  if (action === "erase") return void (await deleteNote(String(id)));
  throw new Notice(tr("errors.unknownAction"));
});
