"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Face } from "@/components/common/face";
import { Bar, Loading, TextLoading } from "@/components/common/skeleton";
import { Tabs } from "@/components/common/tabs";
import { RichText } from "@/components/common/rich-text";
import { useViewer } from "@/components/common/viewer";
import { Feed } from "@/components/job/feed";
import { Composer } from "@/components/job/composer";
import { Button } from "@/components/ui/button";
import { agent } from "@/lib/agents";
import { changeLesson, ask, refresh, useAgent, useOrg, useJobs } from "@/lib/api";
import { useAddress } from "@/lib/address";
import { day, fileName } from "@/lib/phrases";
import type { AgentDetail, AgentId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ModelPicker } from "./model-picker";
import { tr } from "@/lib/i18n";

/** The built-in ones update with the app and are not edited; your company's are added on top. */
function Instructions({ id, base, own }: { id: AgentId; base: string; own: string }) {
  const [editing, setEditing] = useState(false);
  const [fresh, setFresh] = useState(own);
  const save = () => ask(`/api/agents/${id}`, "PUT", { own: fresh }).then(() => refresh("/api/agents")).then(() => { setEditing(false); }, (e: Error) => toast.error(e.message));
  if (!editing) return (
    <div className="space-y-10 py-6">
      <section>
        {own && <><h2 className="mb-3 text-lg font-semibold tracking-tight">{tr("profile.fromCompany")}</h2><RichText>{own}</RichText></>}
        <Button size="lg" variant="outline" className={cn("rounded-full px-5", own && "mt-5")} onClick={() => { setFresh(own); setEditing(true); }}>{own ? tr("common.change") : tr("profile.addFromCompany")}</Button>
      </section>
      <Learned id={id} />
      <section><h2 className="mb-3 text-lg font-semibold tracking-tight">{tr("profile.howItWorks")}</h2><RichText>{base}</RichText></section>
    </div>
  );
  return (
    <div className="space-y-4 py-6">
      <textarea autoFocus value={fresh} onChange={(e) => setFresh(e.target.value)} aria-label={tr("profile.fromCompany")} placeholder={tr("profile.example")} className="field-sizing-content min-h-48 w-full resize-none rounded-2xl border bg-transparent p-4 outline-none focus:border-foreground/30" />
      <div className="sticky bottom-14 flex gap-2 bg-background py-3 md:bottom-0"><Button size="lg" disabled={fresh.trim() === own} className="rounded-full px-5" onClick={() => void save()}>{tr("common.save")}</Button><Button size="lg" variant="ghost" className="rounded-full" onClick={() => setEditing(false)}>{tr("common.cancel")}</Button></div>
    </div>
  );
}

/** What this agent wrote down to work better here. What gets removed does not come back. */
function Learned({ id }: { id: AgentId }) {
  const { data } = useOrg();
  const ownLessons = data?.memory.filter((l) => l.status === "active" && (l.agent === id || l.agent === "all")) ?? [];
  if (!ownLessons.length) return null;
  const failed = (e: Error) => void toast.error(e.message);
  const takeOut = (which: string) => changeLesson(id, which, "retired").then(() => toast(tr("profile.dropped"), { action: { label: tr("common.undo"), onClick: () => void changeLesson(id, which, "active").catch(failed) } }), failed);
  return (
    <section>
      <h2 className="text-lg font-semibold tracking-tight">{tr("profile.learned")}</h2>
      <ul className="mt-1">{ownLessons.map((l) => (
        <li key={l.id} className="flex items-start gap-4 border-b py-3.5 last:border-0">
          <div className="min-w-0 flex-1"><p className="font-medium break-words">{l.lesson}</p><p className="text-sm break-words text-muted-foreground">{[l.reason, l.agent === "all" && tr("profile.forWholeTeam")].filter(Boolean).map((x) => `${String(x).replace(/\.$/, "")}.`).join(" ")}</p></div>
          <Button size="lg" variant="ghost" aria-label={tr("profile.drop", { lesson: l.lesson })} className="-mt-1.5 rounded-full px-4" onClick={() => void takeOut(l.id)}>{tr("common.remove")}</Button>
        </li>
      ))}</ul>
    </section>
  );
}

function Files({ files }: { files: AgentDetail["files"] }) {
  const { open } = useViewer();
  if (!files.length) return <p className="py-14 text-center text-muted-foreground">{tr("profile.noFiles")}</p>;
  return (
    <div className="py-4">{files.map((a) => (
      <button key={a.path} type="button" onClick={() => open(a.path)} className="-mx-3 flex w-[calc(100%+1.5rem)] items-baseline gap-4 rounded-xl px-3 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><span className="flex-1 truncate font-medium">{fileName(a.path)}</span><span className="shrink-0 text-sm text-muted-foreground">{a.date ? day(a.date) : tr("profile.upToDate")}</span></button>
    ))}</div>
  );
}

const frame = "mx-auto max-w-[640px] px-4 pt-8 lg:pt-12";
export const ProfileLoading = () => (
  <div className={frame}>
    <Loading>
      <span className="mb-8 flex items-center gap-5 sm:gap-7"><span className="size-28 shrink-0 rounded-full bg-muted" /><span className="flex-1 space-y-4"><Bar className="h-5 w-32" /><Bar className="w-4/5" /></span></span>
      <span className="block h-[58px] rounded-3xl border" />
    </Loading>
  </div>
);

export function Profile({ id }: { id: AgentId }) {
  const a = agent(id);
  const { data, error } = useAgent(id);
  const { data: jobs } = useJobs();
  const [p, put] = useAddress();
  const requested = p.get("view"), view = requested === "instructions" || requested === "files" ? requested : "work";
  const busy = jobs?.some((t) => t.status === "running" && t.team.includes(id));
  return (
    <div className={frame}>
      <header className="mb-8 flex items-center gap-5 sm:gap-7">
        <motion.span initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><Face id={id} px={112} ring spinning={busy} /></motion.span>
        <div><h1 className="text-2xl font-semibold tracking-tight">{a.name}</h1><p className="mt-1 text-balance text-muted-foreground">{a.phrase}</p><ModelPicker id={id} /></div>
      </header>
      <Composer agent={id} />
      <Tabs id="profile" current={view} onChange={(v) => put({ view: v === "work" ? undefined : v })} options={[{ id: "work", text: tr("profile.tabWork") }, { id: "instructions", text: tr("profile.tabInstructions") }, { id: "files", text: tr("profile.tabFiles") }]} className="mt-8 border-b" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={view} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          {view === "work" ? <Feed from={id} /> : !data ? (error ? <p role="alert" className="py-14 text-center text-muted-foreground">{error.message}</p> : <TextLoading className="py-8" />) : view === "instructions" ? <Instructions id={id} base={data.base} own={data.own} /> : <Files files={data.files} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
