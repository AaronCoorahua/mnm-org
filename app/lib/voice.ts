/** What Groq answers with response_format=verbose_json, only what is used. */
export type Heard = { text?: string; segments?: { text: string; avg_logprob: number; compression_ratio: number; no_speech_prob: number }[] };

/** The model makes up sentences when there is no voice, or repeats one many times: those parts are removed. */
export function cleanUp(o: Heard): string {
  if (!o.segments) return (o.text ?? "").trim();
  const good = o.segments.filter((s) => !(s.no_speech_prob > 0.6 && s.avg_logprob < -0.5) && s.compression_ratio <= 2.4);
  return good.map((s) => s.text.trim()).join(" ").trim();
}

/** What was said goes after what was already written; if it has paragraphs or a list, on its own line. */
export const join = (written: string, said: string) => (written.trim() ? `${written.trimEnd()}${/\n|^- /.test(said) ? "\n\n" : " "}${said}` : said);

const numbers = (t: string) => t.match(/\d+/g) ?? [];
/** The tidied text, or the original if the tidied one has a number nobody said, grew or lost almost everything. */
export function choose(raw: string, tidied: string): string {
  const o = tidied.replace(/<\/?dictation>/g, "").replace(/[«»]/g, (c) => (c === "«" ? "“" : "”")).replace(/[ \t]+$/gm, "").trim();
  const saidNumbers = new Set(numbers(raw));
  return o.length >= raw.length * 0.25 && o.length <= raw.length * 1.2 + 40 && numbers(o).every((n) => saidNumbers.has(n)) ? o : raw;
}

/** The Groq key inside the text of a .env, under either name. */
export const groqKey = (env: string) => /^\s*GROQ(?:_API)?_KEY\s*=\s*["']?([^\s"'#]+)/m.exec(env)?.[1];

/** 75 seconds read as 1:15. */
export const clockTimer = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
