"use client";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAsk } from "@/components/job/ask";
import { splitCommand, type Command } from "@/lib/agents";
import { fileName, humanRequest } from "@/lib/phrases";
import { cn } from "@/lib/utils";
import { Face } from "./face";
import { useViewer } from "./viewer";

const FILE = /^(?!.*(YYYY|topic|their-area|\/name\.))(company|sales|growth|finance|product|operations|drafts|weeks|videos)\/[^\s`]+\.(md|csv|txt|json|png|jpg|webp|mp4)$/;

function FileLink({ filePath, children }: { filePath: string; children: React.ReactNode }) {
  const { open, locate } = useViewer();
  if (!locate(filePath)) return <span>{children}</span>;
  return <button type="button" onClick={(e) => { e.stopPropagation(); open(filePath); }} className="cursor-pointer text-left font-medium break-words text-brand-text underline-offset-4 hover:underline">{children}</button>;
}

/** A command recommended by an agent can be used with one click. */
function Recommended({ command: c, rest, children }: { command: Command; rest: string; children: string }) {
  const ask = useAsk();
  return <button type="button" onClick={(e) => { e.stopPropagation(); ask({ command: c.id, text: rest }); }} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-muted py-0.5 pr-2.5 pl-1 align-middle font-medium transition-colors hover:bg-foreground hover:text-background"><Face id={c.agent} px={20} /><span className="truncate">{children}</span></button>;
}

const PIECES: Components = {
  a: ({ href = "", children }) => (FILE.test(href) ? <FileLink filePath={href}>{children}</FileLink>
    : <a href={href} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="font-medium break-words text-brand-text underline-offset-4 hover:underline">{children}</a>),
  code: ({ children, className }) => {
    const t = String(children);
    if (!className && FILE.test(t)) return <FileLink filePath={t}>{fileName(t)}</FileLink>;
    const { command, rest } = splitCommand(t);
    if (!className && command && !command.ofToday) return <Recommended command={command} rest={rest}>{humanRequest(t)}</Recommended>;
    return <code className={cn("rounded-md bg-muted px-1.5 py-0.5 text-sm break-words", className)}>{children}</code>;
  },
  // What an agent writes may carry an outside image: its text is shown, it is not downloaded.
  img: ({ alt }) => <span className="text-muted-foreground">{alt}</span>,
  table: ({ children }) => <div className="my-3 overflow-x-auto"><table className="w-full text-sm">{children}</table></div>,
};

/** An agent's text, in comfortable type and with files turned into links. */
export function RichText({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("min-w-0 break-words [&_blockquote]:my-3 [&_blockquote]:rounded-xl [&_blockquote]:bg-muted [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote>*:first-child]:mt-0 [&_blockquote>*:last-child]:mb-0 [&_h1]:mt-6 [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1 [&_h3]:font-semibold [&_hr]:my-5 [&_li]:my-1 [&_li]:pl-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2.5 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-muted [&_pre]:p-4 [&_pre]:text-sm [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_strong]:font-semibold [&_td]:border-b [&_td]:py-2 [&_td]:pr-4 [&_td]:align-top [&_th]:border-b [&_th]:py-2 [&_th]:pr-4 [&_th]:text-left [&_th]:font-medium [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0", className)}>
      <Markdown remarkPlugins={[remarkGfm]} components={PIECES}>{children}</Markdown>
    </div>
  );
}
