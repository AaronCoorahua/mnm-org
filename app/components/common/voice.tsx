"use client";
import { LoaderCircle, Mic, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { transcribe } from "@/lib/api";
import { cn } from "@/lib/utils";
import { live } from "@/lib/live";
import { join, clockTimer } from "@/lib/voice";
import { tr } from "@/lib/i18n";

const CAP = 10 * 60; // seconds
const SILENCE = 0.01; // The highest point of a recording with nobody talking stays below this.
const round = "grid shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring";

type Recording = { recorder: MediaRecorder; stream: MediaStream; context: AudioContext; peak: number; frame: number; timer: ReturnType<typeof setInterval>; mute: () => void };

function release(g: Recording) {
  clearInterval(g.timer);
  g.mute();
  cancelAnimationFrame(g.frame);
  g.stream.getTracks().forEach((t) => t.stop());
  void g.context.close().catch(() => {});
}

/** Talk instead of typing: the words appear as they are said and are tidied up at the end. It sends nothing: the person reads it first. */
export function Voice({ text, put, onChange, disabled, className }: { /** What is already written: what is said goes after it. */ text: string; put: (text: string) => void; /** true while recording or transcribing: the box cannot be edited, because the text is still changing. */ onChange?: (busy: boolean) => void; disabled?: boolean; className?: string }) {
  const [status, setStatus] = useState<"done" | "opening" | "recording" | "writing">("done");
  const [seconds, setSeconds] = useState(0);
  const going = useRef<Recording | null>(null);
  const mounted = useRef(true);
  const written = useRef(""); // What was there before talking.
  const wave = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const g = going.current;
      if (g) { g.recorder.onstop = null; if (g.recorder.state !== "inactive") g.recorder.stop(); release(g); }
    };
  }, []);

  const go = (e: typeof status) => { setStatus(e); onChange?.(e !== "done"); };

  async function write(audio: Blob) {
    go("writing");
    try {
      const said = await transcribe(audio);
      if (mounted.current) put(join(written.current, said));
    } catch (e) {
      // What was heard live stays, and the recording is still in memory: nobody wants to repeat three minutes because the internet failed.
      if (mounted.current) toast.error((e as Error).message, { duration: 15_000, action: { label: tr("common.retry"), onClick: () => { if (mounted.current) void write(audio); } } });
    } finally { if (mounted.current) go("done"); }
  }

  async function recordAudio() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return void toast.error(tr("voice.noRecording"));
    written.current = text;
    go("opening");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!mounted.current) return stream.getTracks().forEach((t) => t.stop());
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 }), context = new AudioContext(), analyser = context.createAnalyser();
      context.createMediaStreamSource(stream).connect(analyser);
      const sample = new Float32Array(analyser.fftSize), chunks: Blob[] = [], start = Date.now();
      const g: Recording = { recorder, stream, context, peak: 0, frame: 0, mute: live((said) => put(join(written.current, said))), timer: setInterval(() => {
        const s = (Date.now() - start) / 1000;
        setSeconds(s);
        if (s >= CAP && recorder.state === "recording") recorder.stop();
      }, 250) };
      going.current = g;
      const measure = () => {
        analyser.getFloatTimeDomainData(sample);
        const level = sample.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
        g.peak = Math.max(g.peak, level);
        if (wave.current) wave.current.style.transform = `scale(${1 + Math.min(level, 0.18)})`;
        g.frame = requestAnimationFrame(measure);
      };
      measure();
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        release(g); going.current = null;
        if (g.peak < SILENCE) { go("done"); toast.error(tr("voice.heardNothing")); }
        else void write(new Blob(chunks, { type: recorder.mimeType }));
      };
      recorder.start();
      setSeconds(0);
      go("recording");
    } catch (e) {
      if (!mounted.current) return;
      go("done");
      const n = (e as Error).name;
      toast.error(n === "NotAllowedError" ? tr("voice.notAllowed") : n === "NotFoundError" ? tr("voice.noMicrophone") : tr("voice.busyMicrophone"));
    }
  }
  function discardRecording() {
    const g = going.current;
    if (!g) return;
    g.recorder.onstop = null; g.recorder.stop();
    release(g); going.current = null;
    put(written.current);
    go("done");
  }

  if (status === "recording") return (
    <span className={cn("flex shrink-0 items-center gap-1", className)} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); discardRecording(); } }}>
      <span role="status" className="sr-only">{tr("voice.recording")}</span>
      <button type="button" onClick={discardRecording} aria-label={tr("voice.dropRecording")} title={tr("common.discard")} className={cn(round, "touch-target relative size-8 text-muted-foreground hover:bg-muted hover:text-foreground")}><X className="size-4" /></button>
      <span aria-hidden="true" className="w-10 text-center text-sm text-muted-foreground tabular-nums">{clockTimer(seconds)}</span>
      <span className="relative mx-1 grid size-10 place-items-center">
        <span ref={wave} aria-hidden="true" className="absolute inset-0 rounded-full bg-primary/20 transition-transform duration-75" />
        <button type="button" autoFocus onClick={() => going.current?.recorder.stop()} aria-label={tr("voice.finishToText")} title={tr("common.finish")} className={cn(round, "relative size-10 bg-primary text-primary-foreground hover:bg-brand-hover")}><Square className="size-3.5 fill-current" /></button>
      </span>
    </span>
  );
  const waits = status !== "done";
  return (
    <button type="button" onClick={() => void recordAudio()} disabled={disabled || waits} aria-label={status === "writing" ? tr("voice.toText") : tr("voice.speakInstead")} title={status === "writing" ? tr("voice.toText") : tr("voice.speak")}
      className={cn(round, "size-10 text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground disabled:hover:bg-transparent", !waits && "disabled:opacity-50", className)}>
      {waits ? <LoaderCircle className="size-5 animate-spin" /> : <Mic className="size-5" />}
    </button>
  );
}
