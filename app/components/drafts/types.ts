import type { AgentId, Draft } from "@/lib/types";
import { tr } from "@/lib/i18n";

const TYPES: Record<string, { text: string; agent: AgentId }> = {
  email: { get text() { return tr("draft.type.email"); }, agent: "sales" }, cold_email: { get text() { return tr("draft.type.email"); }, agent: "sales" }, proposal: { get text() { return tr("draft.type.proposal"); }, agent: "sales" }, message: { get text() { return tr("draft.type.message"); }, agent: "sales" }, post: { get text() { return tr("draft.type.post"); }, agent: "growth" }, support: { get text() { return tr("draft.type.reply"); }, agent: "operations" },
};
export const draftType = (b: Draft) => TYPES[b.header.type]?.text ?? tr("draft.text");
export const ownerOf = (b: Draft): AgentId => TYPES[b.header.type]?.agent ?? "coordinator";
export const value = (v?: string) => (v && !/^sin dato/i.test(v) ? v : "");
/** Where or to whom it goes. For a post, only the channel: the calendar says the rest. */
export const recipient = (b: Draft) => (b.header.type === "post" ? value(b.header.to).split(/[,(]/)[0].trim() : value(b.header.to));
/** The address or phone it is sent to, without the rest. Empty if there is none. */
export const addressOf = (v = "") => /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(v)?.[0] ?? /\+?\d[\d ]{7,}\d/.exec(v)?.[0] ?? "";
