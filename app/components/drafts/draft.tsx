"use client";
import { Check, Copy, TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AgentButton } from "@/components/common/agent-button";
import { RichText } from "@/components/common/rich-text";
import { Box } from "@/components/common/box";
import { notifyStarted } from "@/components/job/ask";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { changeDraft, writeTask, launchJob, useOrg } from "@/lib/api";
import { pieceLeaves } from "@/lib/content";
import { withLinks, withoutLinks, chunks } from "@/lib/links";
import { whoIsNext } from "@/lib/phrases";
import type { ToReview } from "@/lib/today";
import type { Draft as Type } from "@/lib/types";
import { value, ownerOf, addressOf, recipient, draftType } from "./types";
import { rich, tr } from "@/lib/i18n";

const field = "w-full resize-none rounded-2xl border bg-transparent px-4 py-3 outline-none focus:border-foreground/30";

/** Copies two versions: an email gets links when pasted and a chat gets plain text. */
const copyText = (t: string) => navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([withLinks(t)], { type: "text/html" }), "text/plain": new Blob([withoutLinks(t)], { type: "text/plain" }) })]);

/** A field of the email with its copy button. */
function TextRow({ title, backup, children }: { title: string; backup: string; children: React.ReactNode }) {
  const [done, setDone] = useState(false);
  const copy = () => navigator.clipboard.writeText(backup).then(() => { setDone(true); setTimeout(() => setDone(false), 1800); }, () => toast.error(tr("draft.copyFailed")));
  return (
    <div className="flex min-h-12 items-center gap-3 py-1">
      <dt className="w-14 shrink-0 text-muted-foreground">{title}</dt>
      <dd className="min-w-0 flex-1 break-words">{children}</dd>
      {backup && <button type="button" aria-label={done ? tr("common.copied") : tr("draft.copyField", { field: title })} title={done ? tr("common.copied") : tr("common.copy")} onClick={() => void copy()} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{done ? <Check className="size-4 text-good" /> : <Copy className="size-4" />}</button>}
    </div>
  );
}

/** A text ready to go out. The agent writes it; the person copies it, sends it and marks it. */
export function Draft({ draft: b, sent, from, onLeave }: { draft: Type; sent: boolean; /** The task that asked for it, if any. */ from?: ToReview; onLeave: () => void }) {
  const [mode, setMode] = useState<"view" | "edit" | "changes" | "signature">("view");
  const router = useRouter();
  const [subject, setSubject] = useState(b.header.subject ?? "");
  const [body, setBody] = useState(b.body);
  const [note, setNote] = useState("");
  const [signature, setSignature] = useState({ name: "", phone: "", linkedin: "" });
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const unsigned = b.warnings?.some((a) => a.id === "signature");
  const withWarnings = Boolean(b.warnings?.length) && !sent;
  const post = b.header.type === "post";
  const { data } = useOrg();
  const customer = data?.customers.find((a) => a.company.toLowerCase() === b.header.company?.trim().toLowerCase());
  const newer = data?.drafts.find((x) => x.file === b.newer);
  const target = addressOf(b.header.to) || addressOf(customer?.contact_info);
  const exits = data && pieceLeaves(b, data.content, data.today);
  const video = /^videos\/[\w/-]+\.mp4$/.test(b.header.attachment ?? "") ? `/api/files?path=${encodeURIComponent(b.header.attachment)}` : undefined;
  const forWhom = post ? recipient(b) : value(b.header.company) || value(b.header.to);

  async function perform(fn: () => Promise<unknown>) {
    setBusy(true);
    try { await fn(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  const move = (action: "sent" | "discard") => perform(async () => {
    await changeDraft({ action, file: b.file });
    // Sending it approves the task, if it left nothing else.
    const closes = action === "sent" && from?.task && from.job!.files.filter((a) => a.startsWith("drafts/")).length === 1 ? from.task.id : undefined;
    const mark = (status: "done" | "review") => (closes ? writeTask({ action: "set", id: closes, data: { status } }) : undefined);
    const r = await mark("done");
    toast(action === "discard" ? tr("draft.discarded") : post ? tr("draft.markedPublished") : tr("draft.markedSent"), { description: whoIsNext(r?.next), action: { label: tr("common.undo"), onClick: () => void changeDraft({ action: "restore", file: b.file }).then(() => mark("review")).catch((e: Error) => toast.error(e.message)) } });
    onLeave();
  });
  const askChanges = () => perform(async () => {
    const id = await launchJob({ agent: ownerOf(b), resumeId: from?.job?.id, text: tr("draft.request", { file: b.file, note: note.trim() }), correction: { file: b.file, note: note.trim() } });
    onLeave();
    notifyStarted(ownerOf(b), () => router.push(`/t/${id}`));
  });

  return (
    <motion.article initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex min-h-full flex-col">
      <SheetTitle className="mb-5 pr-10 font-normal text-muted-foreground">{sent ? tr("draft.sentAlready", { type: draftType(b) }) : forWhom ? tr("draft.for", { type: draftType(b), who: forWhom }) : draftType(b)}{exits && !sent && <span className="block font-medium text-foreground">{exits}</span>}</SheetTitle>
      <div className="flex-1">
        {mode === "view" && newer && !sent && <p className="mb-5 rounded-2xl bg-muted px-4 py-3">{rich("draft.newer", { title: newer.header.subject || draftType(newer), go: (x) => <Link href={`/?draft=${encodeURIComponent(newer.file)}`} className="font-medium underline underline-offset-4">{x}</Link> })}</p>}
        {mode === "edit" ? (
          <div className="space-y-3">
            {!post && <input value={subject} onChange={(e) => setSubject(e.target.value)} aria-label={tr("draft.subject")} className={field} />}
            <textarea autoFocus value={body} onChange={(e) => setBody(e.target.value)} aria-label={tr("draft.text")} className={`${field} field-sizing-content min-h-72`} />
          </div>
        ) : post ? (
          <div className="rounded-2xl border p-5">
            <div className="mb-4 flex items-center gap-3"><span className="grid size-11 place-items-center rounded-full bg-muted"><span className="font-semibold">{data?.company.charAt(0)}</span></span><p className="leading-tight"><span className="font-semibold">{data?.company}</span><span className="block text-sm text-muted-foreground">{tr("draft.looksIn", { where: forWhom || tr("draft.yourProfile") })}</span></p></div>
            <p className="break-words whitespace-pre-wrap">{b.body}</p>
            {video && <div className="mt-4 space-y-2"><video src={video} controls preload="metadata" className="max-h-[60dvh] rounded-xl" /><a href={video} download={b.header.attachment.split("/").pop()} className="inline-block text-sm font-medium underline underline-offset-4">{tr("draft.downloadVideo")}</a></div>}
          </div>
        ) : (
          <>
            <dl className="mb-6 divide-y border-y">
              {b.header.type !== "support" && <TextRow title={tr("draft.to")} backup={target}>{target || <span className="text-muted-foreground">{tr("draft.noAddress")} {customer ? <Link href={`/customers?customer=${encodeURIComponent(customer.company)}`} className="text-foreground underline underline-offset-4">{tr("draft.addIt", { company: customer.company })}</Link> : tr("draft.findAddress")}</span>}</TextRow>}
              {b.header.subject && <TextRow title={tr("draft.subject")} backup={b.header.subject}><span className="font-semibold">{b.header.subject}</span></TextRow>}
            </dl>
            <p className="text-base break-words whitespace-pre-wrap">{chunks(b.body).map((x, i) => (x.url ? <a key={i} href={x.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{x.text}</a> : x.text))}</p>
          </>
        )}
        {mode !== "edit" && withWarnings && (
          <div className="mt-6 flex gap-3 rounded-2xl bg-notice-soft px-4 py-3 text-notice"><TriangleAlert className="mt-0.5 size-[18px] shrink-0" /><div className="space-y-1">{b.warnings!.map((a) => <p key={a.id}>{a.text}</p>)}</div></div>
        )}
        {mode === "view" && value(b.header.sources) && (
          <details className="mt-6 text-sm text-muted-foreground"><summary className="touch-target relative w-fit cursor-pointer rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{tr("draft.sources")}</summary><RichText className="mt-2">{b.header.sources}</RichText></details>
        )}
        {mode === "signature" && (
          <div className="mt-6 space-y-3">
            {([["name", tr("draft.yourName"), "organization"], ["phone", tr("draft.phone"), "tel"], ["linkedin", tr("draft.linkedin"), "url"]] as const).map(([k, text, auto], i) => (
              <input key={k} autoFocus={i === 0} type={k === "linkedin" ? "url" : k === "phone" ? "tel" : "text"} autoComplete={auto} placeholder={text} aria-label={text} value={signature[k]} onChange={(e) => setSignature({ ...signature, [k]: e.target.value })} className={field} />
            ))}
            <p className="text-sm text-muted-foreground">{tr("draft.signatureKept")}</p>
          </div>
        )}
        {mode === "changes" && <Box className="mt-6" focusNow name={tr("draft.askChanges")} hint={tr("draft.changeExample")} current={note} put={setNote} disabled={busy} onVoiceChange={setListening} />}
      </div>
      {!sent && (
        <div className="sticky -bottom-6 mt-6 flex flex-wrap items-center gap-2 border-t bg-popover py-4 sm:-bottom-8">
          {mode === "view" ? (
            <>
              {withWarnings && !copied && (unsigned ? <Button size="lg" onClick={() => setMode("signature")} className="rounded-full px-5">{tr("draft.addSignature")}</Button> : <AgentButton who={ownerOf(b)} onClick={() => { setNote(tr("draft.fixThis", { what: b.warnings!.map((a) => a.text).join(" ") })); setMode("changes"); }}>{tr("draft.haveItFixed")}</AgentButton>)}
              <Button size="lg" variant={withWarnings || copied ? "outline" : "default"} onClick={() => void copyText(b.body).then(() => setCopied(true), () => toast.error(tr("draft.copyFailed")))} className="min-w-[9.25rem] rounded-full px-5">{copied ? <><Check />{tr("common.copied")}</> : <><Copy />{tr("draft.copyText")}</>}</Button>
              <span role="status" className="sr-only">{copied && tr("common.copied")}</span>
              <Button size="lg" variant={copied ? "default" : "outline"} disabled={busy} onClick={() => void move("sent")} className="rounded-full px-5"><Check />{post ? tr("draft.iPublished") : tr("draft.iSent")}</Button>
              <Button size="lg" variant="ghost" onClick={() => setMode("edit")} className="rounded-full">{tr("common.edit")}</Button>
              {!(withWarnings && !unsigned) && <AgentButton variant="ghost" who={ownerOf(b)} onClick={() => setMode("changes")}>{tr("draft.askChanges")}</AgentButton>}
              <Button size="lg" variant="ghost" disabled={busy} onClick={() => void move("discard")} className="ml-auto rounded-full text-muted-foreground">{tr("common.discard")}</Button>
            </>
          ) : (
            <>
              {mode === "changes" ? <AgentButton who={ownerOf(b)} disabled={busy || listening || !note.trim()} onClick={() => void askChanges()}>{tr("draft.askIt")}</AgentButton> : <Button size="lg" disabled={busy || !(mode === "signature" ? signature.name && signature.phone && signature.linkedin : body.trim())} className="rounded-full px-5"
                onClick={() => void (mode === "signature" ? perform(async () => { await changeDraft({ action: "sign", file: b.file, signature }); setMode("view"); }) : perform(async () => { await changeDraft({ action: "save", file: b.file, body, subject: post ? undefined : subject }); setCopied(false); setMode("view"); }))}>{tr("common.save")}</Button>}
              <Button size="lg" variant="ghost" onClick={() => { setMode("view"); setBody(b.body); setSubject(b.header.subject ?? ""); }} className="rounded-full">{tr("common.cancel")}</Button>
            </>
          )}
        </div>
      )}
    </motion.article>
  );
}
