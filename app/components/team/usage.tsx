"use client";
import { Face } from "@/components/common/face";
import { Bar, Loading, RowsLoading } from "@/components/common/skeleton";
import { Meter } from "@/components/shell/usage";
import { agent } from "@/lib/agents";
import { useUsage } from "@/lib/api";
import { together, percentText, bySpending, returnsAt, type UsageWindow } from "@/lib/usage";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

function Limit({ title, v }: { title: string; v: UsageWindow }) {
  return (
    <section>
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 text-4xl font-semibold tracking-tight">{percentText(together(v))}</p>
      <Meter pct={together(v)} className="mt-3 h-2.5" />
      <p className="mt-2 text-sm text-muted-foreground">{v.resets ? tr("spending.resets", { when: returnsAt(v.resets) }) : tr("usage.nothingSince")}</p>
    </section>
  );
}

/** What an agent used. The bar compares it with whoever used the most, not with the limit: there it would barely show. */
function Cell({ n, largest }: { n: number; largest: number }) {
  return (
    <td className="w-24 py-2.5 pl-5 align-middle tabular-nums sm:w-36">
      <span className={cn("block text-right text-sm", n ? "font-medium" : "text-muted-foreground")}>{percentText(n)}</span>
      <span aria-hidden className="mt-1 block h-1 rounded-full bg-muted">{n > 0 && <span className="block h-full min-w-1 rounded-full bg-foreground" style={{ width: `${(n / largest) * 100}%` }} />}</span>
    </td>
  );
}

/** How much of the Claude plan the agents used, together and each one. */
export function Spending() {
  const { data, error } = useUsage();
  if (!data) return error ? <p role="alert" className="py-14 text-center text-muted-foreground">{error.message}</p> : <Loading className="mx-auto max-w-[660px] pt-8"><span className="grid gap-8 sm:grid-cols-2 sm:gap-10">{[0, 1].map((i) => <span key={i} className="h-[123px] space-y-4"><Bar className="w-40" /><Bar className="h-8 w-24" /><Bar className="h-2.5" /></span>)}</span><span className="mt-[76px] block"><RowsLoading rows={8} face={36} className="py-2" /></span></Loading>;
  if (!data.usage) return <p className="py-14 text-center text-balance text-muted-foreground">{tr("usage.nothing")}</p>;
  const { five, week } = data.usage;
  const largest = (v: UsageWindow) => Math.max(...Object.values(v.agents), 0) || 1;
  return (
    <div className="mx-auto max-w-[660px] pt-8 pb-10">
      <div className="grid gap-8 sm:grid-cols-2 sm:gap-10"><Limit title={tr("usage.fiveLimit")} v={five} /><Limit title={tr("usage.weekLimit")} v={week} /></div>
      <table className="mt-10 w-full">
        <thead><tr className="border-b text-sm text-muted-foreground"><th scope="col" className="pb-2 text-left font-normal">{tr("usage.each")}</th><th scope="col" className="pb-2 text-right font-normal">{tr("usage.fiveHours")}</th><th scope="col" className="pb-2 text-right font-normal">{tr("usage.week")}</th></tr></thead>
        <tbody>
          {bySpending(data.usage).map((id) => (
            <tr key={id}>
              <th scope="row" className="py-2 text-left font-medium"><span className="flex items-center gap-3"><Face id={id} px={36} />{agent(id).name}</span></th>
              <Cell n={five.agents[id] ?? 0} largest={largest(five)} /><Cell n={week.agents[id] ?? 0} largest={largest(week)} />
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-6 text-sm text-muted-foreground">{tr("usage.hint")}</p>
    </div>
  );
}
