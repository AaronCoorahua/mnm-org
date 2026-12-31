import { createTranslator } from "use-intl/core";
import en from "../locales/en/app.json" with { type: "json" };
import es from "../locales/es/app.json" with { type: "json" };

/** The languages of the app. To add one: copy a folder in app/locales, translate it and add its line here. English is the reference: its keys are the ones the code can use. */
export const LOCALES = {
  en: { name: "English", tag: "en-US", hour12: true, messages: en },
  es: { name: "Español", tag: "es-PE", hour12: false, messages: es as typeof en },
};
export type Locale = keyof typeof LOCALES;
export const isLocale = (x: unknown): x is Locale => typeof x === "string" && Object.hasOwn(LOCALES, x);

// The app belongs to one person, so there is one language for everything. The server keeps it here and the page has it in <html lang>.
const server = globalThis as unknown as { orgLocale?: Locale };
export const setLocale = (l: Locale) => { server.orgLocale = l; };
export function locale(): Locale {
  const l = typeof document === "undefined" ? server.orgLocale : document.documentElement.lang;
  return isLocale(l) ? l : "en";
}

const make = (l: Locale) => createTranslator({ locale: LOCALES[l].tag, messages: LOCALES[l].messages, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
type Translator = ReturnType<typeof make>;
const translators = new Map<Locale, Translator>();
const translator = () => { const l = locale(); if (!translators.has(l)) translators.set(l, make(l)); return translators.get(l)!; };

export type Key = Parameters<Translator>[0];
type Values = Record<string, string | number | Date>;
/** The text of a key in the app's language. Call it where the text is used, never in a constant outside a function: there it would stay in the first language. */
export const tr = (key: Key, values?: Values): string => translator()(key, values as never);
/** Like `tr`, for a text with links or bold inside: each tag is a function. */
export const rich = (key: Key, values: Parameters<Translator["rich"]>[1]) => translator().rich(key, values as never);
export const hasText = (key: string): key is Key => translator().has(key as Key);

const asDate = (d: Date | string | number) => (typeof d === "string" ? new Date(`${d}T00:00:00`) : new Date(d));
/** A date as this language writes it. “2027-01-05” is that day, whatever the time zone. */
export const dateText = (d: Date | string | number, o: Intl.DateTimeFormatOptions) => asDate(d).toLocaleDateString(LOCALES[locale()].tag, o);
export const numberText = (n: number, o?: Intl.NumberFormatOptions) => n.toLocaleString(LOCALES[locale()].tag, o);
/** “7:30 AM” or “07:30”. Takes an instant or a time like “07:30”. */
export function timeText(d: number | string): string {
  const { tag, hour12 } = LOCALES[locale()];
  return (typeof d === "string" ? new Date(`2027-01-04T${d}:00`) : new Date(d)).toLocaleTimeString(tag, { hour: hour12 ? "numeric" : "2-digit", minute: "2-digit", hour12 });
}
/** Monday to Sunday: “M”, “Mon” or “Monday”. */
export const weekdays = (width: "narrow" | "short" | "long") => Array.from({ length: 7 }, (_, i) => dateText(new Date(2027, 0, 4 + i), { weekday: width }).replace(".", ""));
export const listText = (items: string[]) => new Intl.ListFormat(LOCALES[locale()].tag, { type: "conjunction" }).format(items);
export const capitalize = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
