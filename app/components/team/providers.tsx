"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Bar, Loading } from "@/components/common/skeleton";
import { Button } from "@/components/ui/button";
import { agent } from "@/lib/agents";
import { changeEngine, useEngines } from "@/lib/api";
import { engine } from "@/lib/engines";
import type { EngineView } from "@/lib/types";
import { tr, listText } from "@/lib/i18n";

/** The model is optional: empty, it uses whatever that program is already set to. */
function OwnModel({ m }: { m: EngineView }) {
  const [text, setText] = useState(m.model);
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);
  const field = `model-${m.id}`;
  const save = () => { setSaving(true); setFailure(""); changeEngine({ engine: m.id, model: text }).catch((e: Error) => setFailure(e.message)).finally(() => setSaving(false)); };
  return (
    <form className="mt-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <label htmlFor={field} className="mb-1.5 block text-sm font-medium">{tr("providers.model")}</label>
      <div className="flex gap-2">
        <input id={field} value={text} onChange={(e) => { setText(e.target.value); setFailure(""); }} placeholder={tr("providers.modelHint", { example: engine(m.id).example })} autoComplete="off" spellCheck={false} aria-invalid={Boolean(failure)} aria-describedby={`${field}-error`} className="h-11 min-w-0 flex-1 rounded-xl border bg-transparent px-3 outline-none focus:border-foreground/30 aria-invalid:border-brand-text" />
        <Button type="submit" variant="outline" disabled={saving || text.trim() === m.model} className="rounded-full px-5">{tr("common.save")}</Button>
      </div>
      <p id={`${field}-error`} role="alert" className="mt-1.5 min-h-5 text-sm text-brand-text">{failure}</p>
    </form>
  );
}

function Row({ m, busy, onUse }: { m: EngineView; busy: boolean; onUse: () => void }) {
  const d = engine(m.id), names = m.agents.map((a) => agent(a).name);
  const apart = !m.general && names.length > 0;
  return (
    <li className="border-b py-5 last:border-0">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{d.name}</h3>
          <p className="text-muted-foreground">{d.account}</p>
          {apart && <p className="mt-1 text-sm">{tr("providers.usedBy", { n: names.length, names: listText(names) })}</p>}
        </div>
        {m.general ? <span className="flex h-9 shrink-0 items-center text-sm font-medium">{tr("providers.yours")}</span>
          : m.installed && !m.reason && <Button size="lg" variant="outline" disabled={busy} aria-label={tr("providers.useAll", { name: d.name })} className="rounded-full px-4" onClick={onUse}>{tr("providers.use")}</Button>}
      </div>
      {m.installed && m.reason && <p className="mt-2 text-sm text-brand-text">{m.reason}</p>}
      {m.installed && !m.reason && d.caution && <p className="mt-2 text-sm text-muted-foreground">{d.caution}</p>}
      {m.installed && !m.reason && m.id !== "claude" && m.agents.length > 0 && <OwnModel key={m.model} m={m} />}
      {!m.installed && (
        <details className="mt-2">
          <summary className="touch-target relative w-fit cursor-pointer rounded-sm text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">{tr("providers.howToInstall")}</summary>
          <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm marker:text-muted-foreground">
            <li>{tr("providers.step1")}<code className="mt-1.5 block rounded-xl bg-muted px-3 py-2.5 break-all select-all">{d.install}</code></li>
            <li>{tr("providers.step2")}<code className="mt-1.5 block rounded-xl bg-muted px-3 py-2.5 break-all select-all">{d.signIn}</code></li>
            <li>{tr("providers.step3")} <a href={d.web} target="_blank" rel="noreferrer" className="rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">{tr("providers.page", { name: d.name })}</a></li>
          </ol>
        </details>
      )}
    </li>
  );
}

/** Which program the team works with and which account pays for it. */
export function Providers() {
  const { data, error } = useEngines();
  const [busy, setBusy] = useState(false);
  if (!data) return error ? <p role="alert" className="py-20 text-center text-muted-foreground">{error.message}</p> : <Loading className="mx-auto max-w-[660px] pt-7"><Bar className="w-56" />{[0, 1, 2, 3].map((i) => <span key={i} className="flex h-[89px] flex-col justify-center gap-3 border-b last:border-0"><Bar className="w-32" /><Bar className="w-52" /></span>)}</Loading>;
  const onUse = (m: EngineView) => { setBusy(true); changeEngine({ engine: m.id }).catch((e: Error) => void toast.error(e.message)).finally(() => setBusy(false)); };
  return (
    <div className="mx-auto max-w-[660px] pt-7">
      <h2 className="text-lg font-semibold tracking-tight">{tr("providers.title")}</h2>
      <p className="mt-1 text-muted-foreground">{tr("providers.hint")}</p>
      <ul className="mt-2">{data.map((m) => <Row key={m.id} m={m} busy={busy} onUse={() => onUse(m)} />)}</ul>
    </div>
  );
}
