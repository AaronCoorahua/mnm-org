import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { groqKey, choose, cleanUp, type Heard } from "../voice";
import { Notice } from "./py";
import { company } from "./language";
import { ORG } from "./paths";
import { tr, locale } from "../i18n";

const MAXIMUM = 9_000_000; // Next's proxy keeps up to 10 MB; in opus that is more than 30 minutes.
/** Guides the spelling of frequent names: the team's, the company's and the words of its trade, from company/company.json. Groq takes 224 tokens. */
function words(): string {
  const e = company(), team = tr("dictation.team");
  return [e.name ? tr("dictation.speaksAt", { name: e.name, team }) : tr("dictation.speaks", { team }), e.words && tr("dictation.also", { words: e.words })].filter(Boolean).join(" ").slice(0, 600);
}

/** The key is read from the file each time: it does not enter the environment, which agents inherit, and it can be changed without restarting. */
function key(): string {
  let env = "";
  try { env = readFileSync(path.join(ORG, ".env"), "utf8"); } catch { /* no file is the same as no key */ }
  const k = groqKey(env);
  if (!k) throw new Notice(tr("voice.noKey"));
  return k;
}

const dictated = (t: string) => `<dictation>\n${t}\n</dictation>`;
const example = () => [{ role: "user", content: dictated(tr("dictation.exampleSaid")) }, { role: "assistant", content: tr("dictation.exampleWritten") }];

/** Removes filler words and tidies what was said, without changing its meaning. If something fails, the dictation stays as it is: losing it would be worse. */
async function tidy(raw: string): Promise<string> {
  if (raw.split(/\s+/).length < 6) return raw;
  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST", headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(20_000),
      // The free plan counts what is requested per minute, not what is used: request according to length.
      body: JSON.stringify({ model: "openai/gpt-oss-120b", temperature: 0, reasoning_effort: "low", max_completion_tokens: Math.min(4000, 600 + Math.ceil(raw.length / 2)),
        messages: [{ role: "system", content: tr("dictation.tidy") }, ...example(), { role: "user", content: dictated(raw) }] }),
    });
    if (!r.ok) { console.error("groq tidy", r.status); return raw; }
    const { choices: [c] } = await r.json();
    return c.finish_reason === "stop" ? choose(raw, c.message.content ?? "") : raw;
  } catch (e) { console.error("groq tidy", (e as Error).name); return raw; }
}

/** Turns a recording into text with Whisper, on Groq, and tidies it up. The audio is not kept here. */
export async function transcribe(audio: ArrayBuffer, type: string): Promise<string> {
  const format = /^audio\/(webm|ogg|mp4|wav)\b/.exec(type)?.[1];
  if (!format || !audio.byteLength) throw new Notice(tr("voice.notUnderstood"));
  if (audio.byteLength > MAXIMUM) throw new Notice(tr("voice.tooLong"));
  const data = new FormData();
  data.set("file", new Blob([audio], { type: `audio/${format}` }), `voice.${format}`);
  for (const [k, v] of Object.entries({ model: "whisper-large-v3", language: locale(), temperature: "0", response_format: "verbose_json", prompt: words() })) data.set(k, v);
  const r = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${key()}` }, body: data, signal: AbortSignal.timeout(60_000) })
    .catch(() => { throw new Notice(tr("voice.offline")); });
  if (r.status === 401) throw new Notice(tr("voice.badKey"));
  if (r.status === 429) throw new Notice(tr("voice.limit"));
  if (!r.ok) { console.error("groq", r.status, (await r.text()).slice(0, 300)); throw new Notice(tr("voice.failed")); }
  const raw = cleanUp((await r.json()) as Heard);
  if (!raw) throw new Notice(tr("voice.noVoice"));
  return tidy(raw);
}
