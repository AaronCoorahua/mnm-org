import { tr } from "./i18n.ts";

/** The programs that can run the agents. Each uses the account the person already has; no key is stored here. */
export type EngineId = "claude" | "codex" | "opencode" | "grok";
export type Engine = {
  id: EngineId; name: string; /** Which account it works with. */ readonly account: string;
  /** What you type in a terminal to get it. */ install: string; signIn: string; web: string;
  /** A model as written there. */ example: string;
  /** What is worth knowing before choosing it. */ readonly caution?: string;
};

export const ENGINES: Engine[] = [
  { id: "claude", name: "Claude Code", get account() { return tr("engines.claude.account"); }, install: "npm install -g @anthropic-ai/claude-code", signIn: "claude", web: "https://claude.com/claude-code", example: "claude-sonnet-5-6" },
  { id: "codex", name: "Codex", get account() { return tr("engines.codex.account"); }, install: "npm install -g @openai/codex", signIn: "codex login", web: "https://developers.openai.com/codex", example: "gpt-6.2-sol", get caution() { return tr("engines.codex.note"); } },
  { id: "opencode", name: "OpenCode", get account() { return tr("engines.opencode.account"); }, install: "npm install -g opencode-ai", signIn: "opencode auth login", web: "https://opencode.ai", example: "openrouter/qwen/qwen3-coder" },
  { id: "grok", name: "Grok Build", get account() { return tr("engines.grok.account"); }, install: "npm install -g @xai-official/grok", signIn: "grok login", web: "https://docs.x.ai/build", example: "grok-4.6" },
];
export const engine = (id: string) => ENGINES.find((m) => m.id === id) ?? ENGINES[0];
export const isEngine = (id: unknown): id is EngineId => ENGINES.some((m) => m.id === id);
/** A model name that can be passed to a program: letters, digits and . _ : / @ -, not starting with a hyphen. */
export const validModel = (m: string) => /^[A-Za-z0-9][\w.:/@-]{0,119}$/.test(m);
