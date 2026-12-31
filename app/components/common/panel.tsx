"use client";
import { ArrowLeft } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { tr } from "@/lib/i18n";

type SheetView = { id: number; body: React.ReactNode };
type Place = { sheets: SheetView[]; /** Shows it inside the panel that is already open. Returns false if there is none. */ put: (body: React.ReactNode) => boolean; takeOut: () => void; occupy: () => () => void };
const Context = createContext<Place>({ sheets: [], put: () => false, takeOut: () => {}, occupy: () => () => {} });
export const usePanel = () => useContext(Context);

const box = () => document.querySelector<HTMLElement>('[data-slot="sheet-content"]');
/** Once React has changed what is inside: scroll to the right place and keep the keyboard in the panel. */
const fit = (height: number) => requestAnimationFrame(() => { const c = box(); if (!c) return; c.scrollTop = height; if (!c.contains(document.activeElement)) c.focus({ preventScroll: true }); });

/** One panel at a time: what is opened from another takes its place, with “Back”, instead of stacking on top. */
export function Panels({ children }: { children: React.ReactNode }) {
  const [sheets, setSheets] = useState<SheetView[]>([]);
  const openList = useRef(0), followingOne = useRef(0), heights = useRef<number[]>([]); // How far each one was scrolled before opening the next.
  const pinnedAgent = useMemo(() => ({
    put: (body: React.ReactNode) => {
      if (!openList.current) return false;
      heights.current.push(box()?.scrollTop ?? 0);
      const sheet = { id: ++followingOne.current, body };
      setSheets((v) => [...v, sheet]);
      fit(0);
      return true;
    },
    occupy: () => { openList.current++; return () => { openList.current--; heights.current = []; setSheets([]); }; },
    takeOut: () => { fit(heights.current.pop() ?? 0); setSheets((v) => v.slice(0, -1)); },
  }), []);
  return <Context.Provider value={{ ...pinnedAgent, sheets }}>{children}</Context.Provider>;
}

/** The side panel for the whole app. `contentKey` changes when its content is something else: whatever was opened from the previous one closes. */
export function Panel({ isOpen, onClose, contentKey, children }: { isOpen: boolean; onClose: () => void; contentKey?: string; children: React.ReactNode }) {
  const { sheets, takeOut, occupy } = usePanel();
  const onTop = sheets.at(-1);
  useEffect(() => (isOpen ? occupy() : undefined), [isOpen, contentKey, occupy]);
  return (
    <Sheet open={isOpen} onOpenChange={(yes, e) => { if (yes) return; if (onTop && e.reason === "escape-key") takeOut(); else onClose(); }}>
      <SheetContent className="gap-0 overflow-y-auto p-6 text-base data-[side=right]:w-full sm:p-8 data-[side=right]:sm:max-w-xl">
        {onTop && (
          <div key={onTop.id}>
            <button type="button" onClick={takeOut} className="touch-target relative -ml-2 mb-4 flex h-9 items-center gap-1.5 rounded-full pr-3 pl-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="size-4" />{tr("common.back")}</button>
            {onTop.body}
          </div>
        )}
        {/* What is underneath is not unmounted: what was being written is still there on the way back. */}
        <div hidden={Boolean(onTop)} className="contents">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
