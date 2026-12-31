"use client";
import { useState } from "react";
import { Bar, Loading } from "@/components/common/skeleton";
import { Button } from "@/components/ui/button";
import { changeProjects, useProjects } from "@/lib/api";
import { tr } from "@/lib/i18n";

/** A folder with the only thing you can do with it. */
function Row({ name, detail, failure, action, busy, onPress }: { name: string; detail: string; failure?: string; action: "link" | "remove"; busy: boolean; onPress: () => void }) {
  const text = tr(action === "remove" ? "common.remove" : "project.link");
  return (
    <li className="flex items-center gap-4 border-b py-3.5 last:border-0">
      <div className="min-w-0 flex-1"><p className="font-semibold break-words">{name}</p><p className="text-sm break-all text-muted-foreground">{detail}</p>{failure && <p className="mt-1 text-sm text-brand-text">{failure}</p>}</div>
      <Button size="lg" variant={action === "remove" ? "ghost" : "outline"} disabled={busy} aria-label={`${text} ${name}`} className="rounded-full px-4" onClick={onPress}>{text}</Button>
    </li>
  );
}

/** Where the company's product lives, so the agents can read it. */
export function Project() {
  const { data: p, error } = useProjects();
  const [filePath, setFilePath] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const [another, setAnother] = useState(false);
  if (!p) return error ? <p role="alert" className="py-20 text-center text-muted-foreground">{error.message}</p> : <Loading className="mx-auto max-w-[660px] space-y-4 pt-8"><Bar className="w-32" /><Bar className="w-4/5" /><span className="block h-[68px] rounded-2xl bg-muted" /></Loading>;

  const change = (action: "link" | "remove", which: string) => {
    setBusy(true); setFailure("");
    changeProjects(action, which).then(() => { setFilePath(""); setAnother(false); }, (e: Error) => setFailure(e.message)).finally(() => setBusy(false));
  };
  const existing = p.linked.length > 0;
  return (
    <div className="mx-auto max-w-[660px] pt-7">
      <h2 className="text-lg font-semibold tracking-tight">{tr("project.yours")}</h2>
      <p className="mt-1 text-muted-foreground">{tr("project.hint")}</p>
      {existing && <ul className="mt-4 border-y">{p.linked.map((x) => <Row key={x.path} name={x.name} detail={x.path} failure={x.reason && tr("project.relink", { why: x.reason })} action="remove" busy={busy} onPress={() => change("remove", x.path)} />)}</ul>}
      {existing && !another ? <Button size="lg" variant="outline" className="mt-5 rounded-full px-5" onClick={() => setAnother(true)}>{tr("project.linkAnother")}</Button> : (
        <>
          <form className="mt-7" onSubmit={(e) => { e.preventDefault(); change("link", filePath); }}>
            <label htmlFor="folder" className="mb-1.5 block font-medium">{tr("project.folder")}</label>
            <div className="flex gap-2">
              <input id="folder" autoFocus={another} value={filePath} onChange={(e) => { setFilePath(e.target.value); setFailure(""); }} placeholder="../my-app" autoComplete="off" spellCheck={false} aria-invalid={Boolean(failure)} aria-describedby="folder-error" className="h-11 min-w-0 flex-1 rounded-xl border bg-transparent px-3 outline-none focus:border-foreground/30 aria-invalid:border-brand-text" />
              <Button type="submit" disabled={busy || !filePath.trim()} className="rounded-full px-5">{tr("project.link")}</Button>
            </div>
            <p id="folder-error" role="alert" className="mt-1.5 min-h-5 text-sm text-brand-text">{failure}</p>
          </form>
          {p.nearby.length > 0 && <section className="mt-5"><h3 className="font-medium">{tr("project.nextTo")}</h3><ul className="mt-1">{p.nearby.slice(0, 6).map((x) => <Row key={x.path} name={x.name} detail={x.path} action="link" busy={busy} onPress={() => change("link", x.path)} />)}</ul></section>}
        </>
      )}
    </div>
  );
}
