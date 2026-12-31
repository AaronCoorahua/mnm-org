import { LOCALES, locale } from "./i18n";

type Outcome = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type Listener = { lang: string; continuous: boolean; interimResults: boolean; start(): void; abort(): void; onresult: ((e: Outcome) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
type UsageWindow = { SpeechRecognition?: new () => Listener; webkitSpeechRecognition?: new () => Listener };

/**
 * What is being said, as it is said, using the browser's speech recognition. It is a preview: the good text comes from Groq at
 * the end. If the browser lacks it or it fails, nothing happens: only the preview is missing. Returns how to stop it.
 */
export function live(onHear: (said: string) => void): () => void {
  const v = window as unknown as UsageWindow, Kind = v.SpeechRecognition ?? v.webkitSpeechRecognition;
  if (!Kind) return () => {};
  let off = false, before = "", now = "", waits: ReturnType<typeof setTimeout> | undefined;
  const o = new Kind();
  o.lang = LOCALES[locale()].tag; o.continuous = true; o.interimResults = true;
  o.onresult = (e) => {
    if (off) return;
    now = Array.from(e.results, (r) => r[0].transcript.trim()).join(" ").trim();
    onHear(`${before} ${now}`.trim());
  };
  o.onerror = (e) => { if (e.error !== "no-speech") off = true; };
  // The browser gives up after a long silence or every minute: it is turned on again and continues where it was.
  o.onend = () => {
    if (off) return;
    before = `${before} ${now}`.trim(); now = "";
    waits = setTimeout(turnOn, 200);
  };
  const turnOn = () => { try { if (!off) o.start(); } catch { off = true; } };
  turnOn();
  return () => { off = true; clearTimeout(waits); try { o.abort(); } catch { /* it was already off */ } };
}
