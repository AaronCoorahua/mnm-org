"use client";
import { Check, Languages } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { changeLanguage } from "@/lib/api";
import { LOCALES, locale, tr, type Locale } from "@/lib/i18n";

/** Each language is written in its own language: whoever landed in the wrong one finds theirs. */
export const LANGUAGES = Object.entries(LOCALES).map(([id, l]) => ({ id: id as Locale, name: l.name }));
/** The page is loaded again: everything on it, and the title of the tab, comes in the new language. */
export const useLanguage = () => {
  const [busy, setBusy] = useState(false);
  return { busy, choose: (l: Locale) => { setBusy(true); changeLanguage(l).then(() => location.reload(), (e: Error) => { toast.error(e.message); setBusy(false); }); } };
};

export function LanguageMenu({ className, children }: { className?: string; children?: React.ReactNode }) {
  const { busy, choose } = useLanguage(), current = locale();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger disabled={busy} aria-label={tr("nav.languageLabel", { name: LOCALES[current].name })} className={className}><Languages className="size-6" strokeWidth={1.75} />{children}</DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48 rounded-xl">
        {LANGUAGES.map((l) => <DropdownMenuItem key={l.id} lang={l.id} onClick={() => l.id !== current && choose(l.id)} className="gap-3"><Check className={l.id === current ? "size-4" : "invisible size-4"} />{l.name}</DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
