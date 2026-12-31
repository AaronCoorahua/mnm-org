"use client";
import { useState } from "react";
import { toast } from "sonner";
import { AgentButton } from "@/components/common/agent-button";
import { useAsk } from "@/components/job/ask";
import { LANGUAGES, useLanguage } from "@/components/shell/language-menu";
import { Button } from "@/components/ui/button";
import { changeExample } from "@/lib/api";
import type { Org } from "@/lib/types";
import { tr } from "@/lib/i18n";

/** Freshly installed, you choose the language and tell the agents who they work for: this goes before everything else. With the example on, it reminds you nothing you see is real. */
export function FirstRun({ org: o }: { org: Org }) {
  const ask = useAsk();
  const language = useLanguage();
  const [busy, setBusy] = useState(false);
  const change = (put: boolean) => { setBusy(true); void changeExample(put).catch((e: Error) => toast.error(e.message)).finally(() => setBusy(false)); };
  if (o.example) return <p className="flex items-center justify-between gap-4 rounded-2xl bg-muted py-2 pr-2 pl-4">{tr("first.invented")}<Button variant="ghost" size="lg" disabled={busy} onClick={() => change(false)} className="rounded-full px-4 hover:bg-background">{tr("first.removeThem")}</Button></p>;
  if (o.introduced) return null;
  if (!o.language) return (
    <section className="rounded-2xl border p-5">
      <h2 className="text-lg font-semibold tracking-tight">{tr("first.language")}</h2>
      <p className="mt-1 text-muted-foreground">{tr("first.languageHint")}</p>
      <div className="mt-4 flex flex-wrap gap-2">{LANGUAGES.map((l) => <Button key={l.id} lang={l.id} variant="outline" size="lg" disabled={language.busy} onClick={() => language.choose(l.id)} className="rounded-full px-5">{l.name}</Button>)}</div>
    </section>
  );
  return (
    <section className="rounded-2xl border p-5">
      <h2 className="text-lg font-semibold tracking-tight">{tr("first.title")}</h2>
      <p className="mt-1 text-muted-foreground">{tr("first.text")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <AgentButton who="coordinator" onClick={() => ask({ command: "start" })}>{tr("first.tell")}</AgentButton>
        <Button variant="ghost" size="lg" disabled={busy} onClick={() => change(true)} className="rounded-full px-4">{tr("first.look")}</Button>
      </div>
    </section>
  );
}
