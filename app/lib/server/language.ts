import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { isLocale, locale, setLocale, tr, type Locale } from "../i18n";
import { ORG } from "./paths";
import { Notice, py, saveHistory } from "./py";

/** What the company file says. Anything missing is simply not there. */
export function company(): { name?: string; words?: string; language?: string } {
  try { return JSON.parse(readFileSync(path.join(ORG, "company", "company.json"), "utf8")) ?? {}; } catch { return {}; }
}

/** The language is kept in company/company.json, where the scripts and the agents read it too. The app splitNames again on every visit, in case it was changed by hand. */
export function loadLanguage(): Locale {
  const saved = company().language;
  if (isLocale(saved)) setLocale(saved);
  return locale();
}

/** scripts/org.py writes it: if the company files are still the empty ones, it also swaps them for the ones in the new language. */
export async function chooseLanguage(l: unknown) {
  if (!isLocale(l)) throw new Notice(tr("errors.unknownAction"));
  await py("language", l);
  setLocale(l);
  saveHistory(`Language: ${l}`);
}

/** The language as a name an agent understands: “Spanish”. */
export const languageName = () => new Intl.DisplayNames("en", { type: "language" }).of(loadLanguage()) ?? "English";
