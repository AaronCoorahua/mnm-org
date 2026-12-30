"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

export function Tema({ className, children }: { className?: string; children?: React.ReactNode }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button type="button" aria-label="Cambiar entre claro y oscuro" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} className={cn("transition-transform active:scale-95", className)}>
      <Moon className="size-6 dark:hidden" strokeWidth={1.75} /><Sun className="hidden size-6 dark:block" strokeWidth={1.75} />
      {children}
    </button>
  );
}
