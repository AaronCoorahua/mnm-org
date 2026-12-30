type Resultado = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type Oyente = { lang: string; continuous: boolean; interimResults: boolean; start(): void; abort(): void; onresult: ((e: Resultado) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
type Ventana = { SpeechRecognition?: new () => Oyente; webkitSpeechRecognition?: new () => Oyente };

/**
 * Lo que se va diciendo, mientras se dice, con el reconocimiento del navegador. Es un adelanto: el texto bueno lo da Groq al
 * terminar. Si el navegador no lo tiene o falla, no pasa nada: solo no se ve el adelanto. Devuelve cómo apagarlo.
 */
export function enVivo(alOir: (dicho: string) => void): () => void {
  const v = window as unknown as Ventana, Clase = v.SpeechRecognition ?? v.webkitSpeechRecognition;
  if (!Clase) return () => {};
  let apagado = false, antes = "", ahora = "", espera: ReturnType<typeof setTimeout> | undefined;
  const o = new Clase();
  o.lang = "es-PE"; o.continuous = true; o.interimResults = true;
  o.onresult = (e) => {
    if (apagado) return;
    ahora = Array.from(e.results, (r) => r[0].transcript.trim()).join(" ").trim();
    alOir(`${antes} ${ahora}`.trim());
  };
  o.onerror = (e) => { if (e.error !== "no-speech") apagado = true; };
  // El navegador se cansa con un silencio largo o cada minuto: se vuelve a encender y sigue donde iba.
  o.onend = () => {
    if (apagado) return;
    antes = `${antes} ${ahora}`.trim(); ahora = "";
    espera = setTimeout(prender, 200);
  };
  const prender = () => { try { if (!apagado) o.start(); } catch { apagado = true; } };
  prender();
  return () => { apagado = true; clearTimeout(espera); try { o.abort(); } catch { /* ya estaba apagado */ } };
}
