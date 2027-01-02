import { useOrg } from "@/lib/api";
import { readableSources } from "@/lib/content";
import { tr } from "@/lib/i18n";
import { RichText } from "./rich-text";

/** Where a fact comes from, folded: whoever doubts opens it. */
export function Sources({ text }: { text: string }) {
  const { data } = useOrg();
  const list = readableSources(text, data?.files);
  if (!list.length) return null;
  return <details className="mt-6 text-sm text-muted-foreground"><summary className="touch-target relative w-fit cursor-pointer rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{tr("draft.sources")}</summary><div className="mt-2 space-y-1.5">{list.map((x) => <RichText key={x}>{x}</RichText>)}</div></details>;
}
