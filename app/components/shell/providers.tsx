"use client";
import { MotionConfig } from "motion/react";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { SWRConfig } from "swr";
import { Panels } from "@/components/common/panel";
import { Viewer } from "@/components/common/viewer";
import { Ask } from "@/components/job/ask";
import { Connection } from "./connection";

// SWR waits longer and longer between tries; this app lives on this computer and is back within seconds.
const CONNECTION = { onErrorRetry: (_e: Error, _k: string, _c: unknown, another: (o: { retryCount: number }) => unknown, o: { retryCount: number }) => void setTimeout(() => another(o), 2500) };

function Warnings() {
  const { resolvedTheme } = useTheme();
  return <Toaster position="top-center" theme={resolvedTheme === "dark" ? "dark" : "light"} toastOptions={{ className: "font-sans! rounded-2xl!", classNames: { actionButton: "h-8! rounded-full! px-3! text-sm!" } }} />;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
        <SWRConfig value={CONNECTION}>
          <Panels><Ask><Viewer>{children}</Viewer></Ask></Panels>
          <Connection />
        </SWRConfig>
        <Warnings />
      </MotionConfig>
    </ThemeProvider>
  );
}
