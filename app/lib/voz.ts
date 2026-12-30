/** Lo que contesta Groq con response_format=verbose_json, solo lo que se usa. */
export type Oido = { text?: string; segments?: { text: string; avg_logprob: number; compression_ratio: number; no_speech_prob: number }[] };

/** El modelo inventa frases cuando no hay voz, o repite una muchas veces: esos trozos se quitan. */
export function limpiar(o: Oido): string {
  if (!o.segments) return (o.text ?? "").trim();
  const buenos = o.segments.filter((s) => !(s.no_speech_prob > 0.6 && s.avg_logprob < -0.5) && s.compression_ratio <= 2.4);
  return buenos.map((s) => s.text.trim()).join(" ").trim();
}

/** Lo dicho va después de lo que ya estaba escrito; si trae párrafos o una lista, en su propio renglón. */
export const juntar = (escrito: string, dicho: string) => (escrito.trim() ? `${escrito.trimEnd()}${/\n|^- /.test(dicho) ? "\n\n" : " "}${dicho}` : dicho);

const numeros = (t: string) => t.match(/\d+/g) ?? [];
/** El texto ordenado, o el original si el ordenado trae un número que nadie dijo, creció o perdió casi todo. */
export function elegir(crudo: string, ordenado: string): string {
  const o = ordenado.replace(/<\/?dictado>/g, "").replace(/[«»]/g, (c) => (c === "«" ? "“" : "”")).replace(/[ \t]+$/gm, "").trim();
  const dichos = new Set(numeros(crudo));
  return o.length >= crudo.length * 0.25 && o.length <= crudo.length * 1.2 + 40 && numeros(o).every((n) => dichos.has(n)) ? o : crudo;
}

/** La clave de Groq dentro del texto de un .env, con cualquiera de los dos nombres. */
export const claveGroq = (env: string) => /^\s*GROQ(?:_API)?_KEY\s*=\s*["']?([^\s"'#]+)/m.exec(env)?.[1];

/** 75 segundos se leen 1:15. */
export const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
