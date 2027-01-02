"use client";
import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AgentButton } from "@/components/common/agent-button";
import { Bar, Loading, RowsLoading } from "@/components/common/skeleton";
import { Panel } from "@/components/common/panel";
import { Tabs } from "@/components/common/tabs";
import { useViewer } from "@/components/common/viewer";
import { useAsk } from "@/components/job/ask";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { neglect } from "@/lib/customers";
import { writeCustomer, useOrg } from "@/lib/api";
import { useSearch, useAddress } from "@/lib/address";
import type { Customer } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CustomerDetail } from "./detail";
import { hasTrialEnd, move } from "./stage";
import { TableView } from "./table-view";
import { Board } from "./board";
import { tr } from "@/lib/i18n";

function NewOne({ onCreate }: { onCreate: (name: string) => void }) {
  const [name, setName] = useState("");
  const create = () => writeCustomer({ action: "add", data: { company: name.trim() } }).then(() => onCreate(name.trim()), (e: Error) => toast.error(e.message));
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void create(); }}>
      <SheetTitle className="sr-only">{tr("customers.new")}</SheetTitle>
      <input autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label={tr("customers.name")} placeholder={tr("customers.name")} className="w-[calc(100%-2.5rem)] bg-transparent text-lg font-semibold outline-none placeholder:text-muted-foreground" />
      <Button type="submit" size="lg" disabled={!name.trim()} className="rounded-full px-5">{tr("common.add")}</Button>
    </form>
  );
}

const frame = "flex min-h-[calc(100dvh-6rem)] flex-col px-4 pt-6 md:min-h-[calc(100dvh-2.5rem)] lg:px-8 lg:pt-9";
export const CustomersLoading = () => (
  <div className={frame}>
    <Loading>
      <span className="block h-11 rounded-full bg-muted sm:max-w-sm" />
      <span className="h-[52px] sm:hidden" />
      <span className="mt-4 flex h-11 items-center gap-6 border-b max-sm:mt-[68px]"><Bar className="w-12" /><Bar className="w-16" /></span>
      <span className="mt-14 block divide-y border-t max-md:mt-3 max-md:border-0"><RowsLoading rows={8} face={36} /></span>
    </Loading>
  </div>
);

/** Every customer, where they stand and what is next. The agents keep it up to date and you can change anything. */
export function Customers() {
  const { data: o, error } = useOrg();
  const ask = useAsk();
  const viewer = useViewer();
  const [p, put] = useAddress();
  const [q, setQ] = useSearch();
  const neglectedOnly = p.get("only") === "neglected";
  const [createNew, setCreateNew] = useState(false);
  const [toTry, setToTry] = useState<string>(); // The customer whose trial is about to start and still has no end.
  const view = p.get("view") === "board" ? "board" : "table";
  if (!o) return error ? <p role="alert" className="py-24 text-center text-muted-foreground">{error.message}</p> : <CustomersLoading />;

  const selected = o.customers.find((a) => a.company === p.get("customer"));
  const neglected = o.customers.filter((a) => neglect(a, o.activity, o.today)).length;
  const happens = (a: Customer) => (!neglectedOnly || !neglected || Boolean(neglect(a, o.activity, o.today))) && `${a.company} ${a.contact} ${a.tax_id}`.toLowerCase().includes(q.trim().toLowerCase());
  const open = (a: Customer) => put({ customer: a.company });
  // If it was lost, it opens so you can write down why: it teaches the most and is the first thing forgotten.
  const onMove: typeof move = (a, e) => {
    if (e === "trial" && a.stage !== e && !hasTrialEnd(a)) { setToTry(a.id); open(a); return; }
    setToTry(undefined);
    move(a, e);
    if (e === "lost") open(a);
  };
  const viewProps = { org: o, happens, open, onMove };
  return (
    <div className={frame}>
      <h1 className="sr-only">{tr("nav.customers")}</h1>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full bg-muted px-4 focus-within:ring-2 focus-within:ring-ring sm:max-w-sm"><Search className="size-[18px] shrink-0 text-muted-foreground" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("customers.search")} aria-label={tr("customers.search")} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" /></label>
        <div className="flex flex-wrap gap-2 max-sm:order-last max-sm:basis-full sm:ml-auto">
          <AgentButton who="sales" className="h-11" onClick={() => ask({ command: "incoming" })}>{tr("customers.someoneWrote")}</AgentButton>
          <AgentButton who="sales" variant="ghost" className="h-11" onClick={() => ask({ command: "prospect" })}>{tr("customers.findMore")}</AgentButton>
        </div>
        <Button size="lg" variant="outline" aria-label={tr("customers.add")} className="h-11 rounded-full px-4 max-sm:w-11 max-sm:px-0" onClick={() => setCreateNew(true)}><Plus /><span className="max-sm:hidden">{tr("customers.one")}</span></Button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 border-b">
        <Tabs id="customers" current={view} onChange={(view) => put({ view: view === "board" ? view : undefined })} options={[{ id: "table", text: tr("customers.table") }, { id: "board", text: tr("customers.board") }]} className="flex-1" />
        {viewer.locate("sales/strategy.md") && <button type="button" onClick={() => viewer.open("sales/strategy.md")} className="touch-target relative h-8 rounded-full px-3 text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{tr("common.seeStrategy")}</button>}
        {neglected > 0 && <button type="button" aria-pressed={neglectedOnly} onClick={() => put({ only: neglectedOnly ? undefined : "neglected" })} className={cn("touch-target relative h-8 rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", neglectedOnly ? "bg-foreground text-background" : "text-brand-text hover:bg-muted")}>{tr("customer.neglected", { n: neglected })}</button>}
      </div>
      {!o.customers.some(happens) ? <p className="py-20 text-center text-muted-foreground">{q ? tr("customer.noneNamed", { q: q.trim() }) : tr("customers.none")}</p> : view === "table" ? <TableView {...viewProps} /> : <Board {...viewProps} />}
      <Panel isOpen={Boolean(selected) || createNew} onClose={() => { setCreateNew(false); setToTry(undefined); if (selected) put({ customer: undefined }); }} contentKey={selected?.id}>
        {selected ? <CustomerDetail key={selected.id} customer={selected} org={o} onMove={onMove} toTry={toTry === selected.id} onTry={() => setToTry(undefined)} /> : createNew && <NewOne onCreate={(a) => { setCreateNew(false); put({ customer: a }); }} />}
      </Panel>
    </div>
  );
}
