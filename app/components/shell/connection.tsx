"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { AppOff, useJobs, useVersion } from "@/lib/api";
import { tr } from "@/lib/i18n";

/** If the app shuts down, it is said once and goes away by itself on return. */
export function Connection() {
  const { error } = useJobs();
  const openId = useRef("");
  const version = useVersion();
  // The app was built again: this page belongs to the previous version. If something is half written, it is not lost.
  useEffect(() => {
    if (!version) return;
    if (!openId.current) openId.current = version;
    if (openId.current === version) return;
    openId.current = version;
    if ([...document.querySelectorAll("textarea")].some((x) => x.value.trim())) toast(tr("app.changed"), { duration: Infinity, action: { label: tr("app.update"), onClick: () => location.reload() } });
    else location.reload();
  }, [version]);
  return (
    <AnimatePresence>
      {error instanceof AppOff && <motion.p role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="fixed bottom-20 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-foreground px-5 py-2.5 text-center text-sm text-background md:bottom-6">{tr("app.off")}</motion.p>}
    </AnimatePresence>
  );
}
