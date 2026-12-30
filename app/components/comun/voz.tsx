"use client";
import { LoaderCircle, Mic, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { transcribir } from "@/lib/api";
import { cn } from "@/lib/utils";
import { enVivo } from "@/lib/en-vivo";
import { juntar, reloj } from "@/lib/voz";

const TOPE = 10 * 60; // segundos
const SILENCIO = 0.01; // El punto más alto de una grabación sin nadie hablando queda por debajo.
const redondo = "grid shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring";

type Grabacion = { grabador: MediaRecorder; flujo: MediaStream; contexto: AudioContext; pico: number; cuadro: number; tic: ReturnType<typeof setInterval>; callar: () => void };

function soltar(g: Grabacion) {
  clearInterval(g.tic);
  g.callar();
  cancelAnimationFrame(g.cuadro);
  g.flujo.getTracks().forEach((t) => t.stop());
  void g.contexto.close().catch(() => {});
}

/** Hablar en vez de escribir: lo dicho aparece mientras se dice y, al terminar, queda ordenado. No manda nada: la persona lo lee antes. */
export function Voz({ valor, poner, alCambiar, desactivado, className }: { /** Lo que ya está escrito: lo dicho va después. */ valor: string; poner: (texto: string) => void; /** true mientras graba o transcribe: el cuadro no se puede editar, porque el texto todavía cambia. */ alCambiar?: (ocupado: boolean) => void; desactivado?: boolean; className?: string }) {
  const [estado, setEstado] = useState<"listo" | "abriendo" | "grabando" | "escribiendo">("listo");
  const [segundos, setSegundos] = useState(0);
  const actual = useRef<Grabacion | null>(null);
  const vivo = useRef(true);
  const escrito = useRef(""); // Lo que había antes de hablar.
  const onda = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      const g = actual.current;
      if (g) { g.grabador.onstop = null; if (g.grabador.state !== "inactive") g.grabador.stop(); soltar(g); }
    };
  }, []);

  const pasar = (e: typeof estado) => { setEstado(e); alCambiar?.(e !== "listo"); };

  async function escribir(audio: Blob) {
    pasar("escribiendo");
    try {
      const texto = await transcribir(audio);
      if (vivo.current) poner(juntar(escrito.current, texto));
    } catch (e) {
      // Queda lo que se oyó en vivo, y la grabación sigue en memoria: nadie quiere repetir tres minutos porque falló internet.
      if (vivo.current) toast.error((e as Error).message, { duration: 15_000, action: { label: "Reintentar", onClick: () => { if (vivo.current) void escribir(audio); } } });
    } finally { if (vivo.current) pasar("listo"); }
  }

  async function grabar() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return void toast.error("Este navegador no deja grabar. Prueba con Chrome o Edge.");
    escrito.current = valor;
    pasar("abriendo");
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!vivo.current) return flujo.getTracks().forEach((t) => t.stop());
      const grabador = new MediaRecorder(flujo, { audioBitsPerSecond: 32_000 }), contexto = new AudioContext(), oido = contexto.createAnalyser();
      contexto.createMediaStreamSource(flujo).connect(oido);
      const muestra = new Float32Array(oido.fftSize), partes: Blob[] = [], inicio = Date.now();
      const g: Grabacion = { grabador, flujo, contexto, pico: 0, cuadro: 0, callar: enVivo((dicho) => poner(juntar(escrito.current, dicho))), tic: setInterval(() => {
        const s = (Date.now() - inicio) / 1000;
        setSegundos(s);
        if (s >= TOPE && grabador.state === "recording") grabador.stop();
      }, 250) };
      actual.current = g;
      const medir = () => {
        oido.getFloatTimeDomainData(muestra);
        const nivel = muestra.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
        g.pico = Math.max(g.pico, nivel);
        if (onda.current) onda.current.style.transform = `scale(${1 + Math.min(nivel, 0.18)})`;
        g.cuadro = requestAnimationFrame(medir);
      };
      medir();
      grabador.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
      grabador.onstop = () => {
        soltar(g); actual.current = null;
        if (g.pico < SILENCIO) { pasar("listo"); toast.error("No se escuchó nada. Revisa que el micrófono esté encendido."); }
        else void escribir(new Blob(partes, { type: grabador.mimeType }));
      };
      grabador.start();
      setSegundos(0);
      pasar("grabando");
    } catch (e) {
      if (!vivo.current) return;
      pasar("listo");
      const n = (e as Error).name;
      toast.error(n === "NotAllowedError" ? "El navegador no tiene permiso para usar el micrófono. Actívalo en el candado de la barra de direcciones." : n === "NotFoundError" ? "No encuentro ningún micrófono conectado." : "No pude abrir el micrófono. Quizá lo está usando otro programa.");
    }
  }
  function cancelar() {
    const g = actual.current;
    if (!g) return;
    g.grabador.onstop = null; g.grabador.stop();
    soltar(g); actual.current = null;
    poner(escrito.current);
    pasar("listo");
  }

  if (estado === "grabando") return (
    <span className={cn("flex shrink-0 items-center gap-1", className)} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancelar(); } }}>
      <span role="status" className="sr-only">Grabando</span>
      <button type="button" onClick={cancelar} aria-label="Descartar la grabación" title="Descartar" className={cn(redondo, "toque relative size-8 text-muted-foreground hover:bg-muted hover:text-foreground")}><X className="size-4" /></button>
      <span aria-hidden="true" className="w-10 text-center text-sm text-muted-foreground tabular-nums">{reloj(segundos)}</span>
      <span className="relative mx-1 grid size-10 place-items-center">
        <span ref={onda} aria-hidden="true" className="absolute inset-0 rounded-full bg-primary/20 transition-transform duration-75" />
        <button type="button" autoFocus onClick={() => actual.current?.grabador.stop()} aria-label="Terminar y pasarlo a texto" title="Terminar" className={cn(redondo, "relative size-10 bg-primary text-primary-foreground hover:bg-brand-hover")}><Square className="size-3.5 fill-current" /></button>
      </span>
    </span>
  );
  const espera = estado !== "listo";
  return (
    <button type="button" onClick={() => void grabar()} disabled={desactivado || espera} aria-label={estado === "escribiendo" ? "Pasándolo a texto" : "Hablar en vez de escribir"} title={estado === "escribiendo" ? "Pasándolo a texto" : "Hablar"}
      className={cn(redondo, "size-10 text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground disabled:hover:bg-transparent", !espera && "disabled:opacity-50", className)}>
      {espera ? <LoaderCircle className="size-5 animate-spin" /> : <Mic className="size-5" />}
    </button>
  );
}
