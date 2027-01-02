import { Play } from "lucide-react";

const url = (path: string) => `/api/files?path=${encodeURIComponent(path)}`;

/** A finished video, to watch it right there. */
export const Video = ({ path }: { path: string }) => <video src={url(path)} controls preload="metadata" playsInline className="max-h-[52dvh] max-w-full rounded-2xl bg-muted" />;

/** Its first seconds as a small picture, next to its name in a list. */
export const Thumb = ({ path }: { path: string }) => (
  <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-foreground text-white">
    <video src={`${url(path)}#t=1.5`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden className="absolute inset-0 size-full object-cover opacity-80" />
    <Play className="relative size-4 fill-current drop-shadow" />
  </span>
);

export const downloadVideo = (path: string) => { const a = document.createElement("a"); a.href = url(path); a.download = path.split("/").pop()!; a.click(); };
