"use client";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { isActive, neglect, sortRows, lastContact, type SortKey } from "@/lib/customers";
import { useAddress } from "@/lib/address";
import { shortDay, valueText } from "@/lib/phrases";
import type { Customer, Org } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Stage, type move } from "./stage";
import { Initial } from "./initial";
import { tr } from "@/lib/i18n";

const COLUMNS: { id?: SortKey; readonly text: string; widthPx?: string }[] = [
  { id: "company", get text() { return tr("customers.one"); }, widthPx: "w-[24%]" }, { id: "stage", get text() { return tr("customer.stage"); }, widthPx: "w-44" }, { get text() { return tr("customer.nextStep"); } }, { id: "date", get text() { return tr("customer.byWhen"); }, widthPx: "w-32" }, { id: "contact", get text() { return tr("customer.lastContact"); }, widthPx: "w-36 max-lg:hidden" }, { id: "priority", get text() { return tr("customer.priority"); }, widthPx: "w-24 max-lg:hidden" },
];

/** All customers, one per row. On a phone, the same information stacked. */
export function TableView({ org: o, happens, open, onMove }: { org: Org; happens: (a: Customer) => boolean; open: (a: Customer) => void; onMove: typeof move }) {
  const [p, put] = useAddress();
  const order = { by: COLUMNS.find((c) => c.id && c.id === p.get("sort"))?.id ?? "date", reversed: p.get("dir") === "reversed" };
  const sorts = (id: SortKey) => put({ sort: id === "date" ? undefined : id, dir: id === order.by && !order.reversed ? "reversed" : undefined });
  const rows = sortRows(o, order.by, order.reversed).filter(happens);
  const when = (a: Customer) => {
    const bad = neglect(a, o.activity, o.today);
    return <span title={bad} className={cn((bad || (a.next_date && a.next_date <= o.today && isActive(a))) && "font-medium text-brand-text")}>{a.next_date ? shortDay(a.next_date) : bad ?? ""}</span>;
  };
  return (
    <>
      <div className="mt-4 hidden md:block">
        <Table className="table-fixed text-base">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {COLUMNS.map(({ id, text, widthPx }) => (
                <TableHead key={text} aria-sort={id === order.by ? (order.reversed ? "descending" : "ascending") : undefined} className={cn("font-normal text-muted-foreground", widthPx)}>
                  {id ? <button type="button" onClick={() => sorts(id)} className={cn("touch-target relative inline-flex items-center gap-1 outline-none hover:text-foreground focus-visible:underline", id === order.by && "font-medium text-foreground")}>{text}{id === order.by && (order.reversed ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />)}</button> : text}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((a) => (
              <TableRow key={a.id} onClick={() => open(a)} className={cn("relative cursor-pointer", !isActive(a) && "opacity-55")}>
                <TableCell className="py-3">
                  <button type="button" onClick={(e) => { e.stopPropagation(); open(a); }} className="whole-row flex w-full items-center gap-3 text-left"><Initial name={a.company} px={36} /><span className="min-w-0"><span className="block truncate font-semibold">{a.company}</span>{a.contact && <span className="block truncate text-sm text-muted-foreground">{a.contact}</span>}</span></button>
                </TableCell>
                <TableCell><Stage bare customer={a} stages={o.stages} onMove={onMove} /></TableCell>
                <TableCell className="whitespace-normal"><span className="line-clamp-2">{a.next_step || <span className="text-muted-foreground">{a.stage === "lost" && a.lost_reason ? a.lost_reason : tr("customer.toDecide")}</span>}</span></TableCell>
                <TableCell>{when(a)}</TableCell>
                <TableCell className="text-muted-foreground max-lg:hidden">{shortDay(lastContact(a, o.activity)) || tr("customer.noStep")}</TableCell>
                <TableCell className={cn("max-lg:hidden", a.priority === "high" ? "font-medium" : "text-muted-foreground")}>{valueText("priority", a.priority)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="mt-3 md:hidden">
        {rows.map((a) => (
          <li key={a.id} className={cn("relative border-b py-4 last:border-0", !isActive(a) && "opacity-55")}>
            <button type="button" onClick={() => open(a)} className="whole-row flex w-full items-start gap-3 text-left"><Initial name={a.company} px={40} /><span className="min-w-0 flex-1"><span className="flex items-baseline gap-3"><span className="flex-1 truncate font-semibold">{a.company}</span><span className="shrink-0 text-sm">{when(a)}</span></span><span className="line-clamp-2 text-muted-foreground">{a.next_step || tr("customer.decideNext")}</span></span></button>
            <div className="mt-1 pl-[52px]"><Stage bare customer={a} stages={o.stages} onMove={onMove} /></div>
          </li>
        ))}
      </ul>
    </>
  );
}
