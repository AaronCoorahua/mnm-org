import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

/** What was chosen on a screen lives in its address: it is still there after reloading or going back. An empty value is removed. */
export function useAddress() {
  const p = useSearchParams(), filePath = usePathname();
  const put = (change: Record<string, string | undefined>) => {
    const q = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(change)) { if (v) q.set(k, v); else q.delete(k); }
    window.history.replaceState(null, "", `${filePath}${q.size ? `?${q}` : ""}`);
  };
  return [p, put] as const;
}

/** A search text: seen instantly while typing and kept in the address. */
export function useSearch(key = "q") {
  const [p, put] = useAddress();
  const inUrl = p.get(key) ?? "";
  const [q, setQ] = useState(inUrl);
  const [before, setBefore] = useState(inUrl);
  // The search was cleared from outside, for example by tapping the section in the menu again.
  if (inUrl !== before) { setBefore(inUrl); if (!inUrl) setQ(""); }
  return [q, (v: string) => { setQ(v); put({ [key]: v }); }] as const;
}
