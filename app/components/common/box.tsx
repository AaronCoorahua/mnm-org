"use client";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Voice } from "./voice";
import { tr } from "@/lib/i18n";

type Props = { current: string; put: (text: string) => void; /** Shown above. Without it, `name` tells those who cannot see the screen. */ label?: string; name?: string; hint?: string; focusNow?: boolean; disabled?: boolean; /** true while recording or turning speech into text. */ onVoiceChange?: (busy: boolean) => void; /** On Enter; Shift and Enter adds a line. */ onSend?: () => void; /** No border: it is already inside another box. */ loose?: boolean; className?: string };

/** Where you type or talk. It starts as one row, grows with the text and, from about eight, scrolls inside. */
export function Box({ current, put, label, name, hint, focusNow, disabled, onVoiceChange, onSend, loose, className }: Props) {
  const id = useId();
  const [listening, setListening] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  // While talking, the latest words stay in view; at the end, the cursor goes last so you can keep typing.
  useEffect(() => { const a = area.current; if (listening && a) a.scrollTop = a.scrollHeight; }, [current, listening]);
  const changesVoice = (o: boolean) => { setListening(o); onVoiceChange?.(o); if (!o) requestAnimationFrame(() => { const a = area.current; if (a) { a.focus(); a.setSelectionRange(a.value.length, a.value.length); a.scrollTop = a.scrollHeight; } }); };
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="mb-1.5 block text-muted-foreground">{label}</label>}
      <div className={cn("flex items-end gap-1", !loose && "rounded-3xl border py-1 pr-1 pl-4 transition-colors focus-within:border-foreground/30")}>
        <textarea ref={area} id={id} value={current} rows={1} autoFocus={focusNow} readOnly={disabled || listening} aria-label={label ? undefined : name} placeholder={listening ? tr("voice.listening") : hint}
          onChange={(e) => put(e.target.value)}
          onKeyDown={(e) => { if (onSend && !listening && e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); onSend(); } }}
          className={cn("field-sizing-content max-h-52 min-w-0 flex-1 resize-none bg-transparent py-2 leading-6 outline-none transition-colors placeholder:text-muted-foreground", listening && "text-foreground/65")} />
        <Voice text={current} put={put} disabled={disabled} onChange={changesVoice} />
      </div>
    </div>
  );
}
