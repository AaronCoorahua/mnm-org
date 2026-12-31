"use client";
import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Filters or tabs with a line that slides to the chosen one. */
export function Tabs<T extends string>({ id, current, options, onChange, className }: { id: string; current: T; options: { id: T; text: string }[]; onChange: (v: T) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  // On a phone they do not all fit: the chosen one is shown whole.
  useEffect(() => {
    const c = box.current, e = c?.querySelector<HTMLElement>("[aria-selected=true]");
    if (!c || !e || c.scrollWidth <= c.clientWidth) return;
    const { left, right } = e.getBoundingClientRect(), frame = c.getBoundingClientRect();
    if (left < frame.left) c.scrollLeft -= frame.left - left + 24; else if (right > frame.right) c.scrollLeft += right - frame.right + 24;
  }, [current]);
  return (
    <div ref={box} role="tablist" className={cn("flex gap-6", className)}>
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={o.id === current} onClick={() => onChange(o.id)}
          className={cn("relative h-11 whitespace-nowrap rounded-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", o.id === current ? "font-semibold" : "text-muted-foreground hover:text-foreground")}>
          {o.text}
          {o.id === current && <motion.span layoutId={id} className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground" />}
        </button>
      ))}
    </div>
  );
}
