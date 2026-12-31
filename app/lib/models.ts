import { tr } from "./i18n.ts";

/** The Claude models to choose from, lightest to most capable. All of them use the plan. */
export const MODELS: { id: string; readonly says: string }[] = [
  { id: "claude-haiku-5-5", get says() { return tr("models.haiku"); } },
  { id: "claude-sonnet-5-6", get says() { return tr("models.sonnet"); } },
  { id: "claude-opus-5-6", get says() { return tr("models.opus"); } },
  { id: "claude-fable-5-2", get says() { return tr("models.fable"); } },
];
