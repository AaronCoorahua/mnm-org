/** What an agent can read of a folder that is not its own. Pure: takes paths and returns Claude Code rules. */
import path from "node:path";
import { tr } from "../i18n.ts";

/** Where an agent writes, whatever the engine. The rest of the folder is read only. */
export const WRITES = ["sales", "growth", "finance", "product", "operations", "drafts", "weeks", "videos"];
export const WRITES_SINGLE = ["company/business.md", "company/decisions.md"];
/** Telling what the company does is the only thing that lets an agent write its goals and prices: the person is dictating it. */
export const AT_START = ["company/goals.md", "company/company.json", "company/voice.md"];
/** The only thing that runs in the console. `*` is anything after it. */
export const RUNS = [...["status", "check *", "reading *", "calc *", "search *", "list *", "add *", "set *", "remove tasks *"].map((c) => `python scripts/org.py ${c}`), "node scripts/video.mjs *"];

/** A path as Claude's rules write it: C:\My things becomes //c/My things. */
export const asRule = (p: string) => "//" + p.replace(/\\/g, "/").replace(/^([A-Za-z]):/, (_, d: string) => d.toLowerCase()).replace(/^\//, "");
/** Whether `child` is in `parent` or is the same folder. */
export const within = (parent: string, child: string) => { const r = path.relative(parent, child); return r === "" || (r.split(path.sep)[0] !== ".." && !path.isAbsolute(r)); };

/** Why that folder cannot be linked, told to the person. Paths arrive complete and without symbolic links. */
export function whyNot(folder: string, org: string, home: string, isRepo: boolean): string | undefined {
  if (within(org, folder)) return tr("projects.isOrg");
  if (within(folder, home) || path.parse(folder).root === folder) return tr("projects.wholeComputer");
  if (within(folder, org) && !isRepo) return tr("projects.tooWide");
  if (/[()[\]{}*?!,]/.test(folder)) return tr("projects.badSigns");
}

/** Where projects usually keep keys. It does not cover them all: that is why SECURITY.md asks not to have them there. */
export const SECRETS = [".env", ".env.*", ".npmrc", "*.pem", "*.key", "*.p12", "*.pfx", "*.tfvars", "*.tfstate*", "credentials*", "service-account*", ".git/**", ".ssh/**", ".aws/**"];
/** Read the project, without its keys and without changing anything. Its CLAUDE.md is for whoever programs it: if it were loaded, the agent would take it as orders. */
export function permissionsOf(folder: string, org: string) {
  const r = asRule(folder), inside = within(folder, org), clean = folder.replace(/\\/g, "/");
  return {
    allow: [`Read(${r}/**)`],
    deny: [...SECRETS.map((c) => `Read(${r}/**/${c})`), ...(inside ? [] : [`Edit(${r}/**)`])],
    // If MNM Org is inside the project, MNM Org's own CLAUDE.md is read.
    notLoaded: inside ? ["CLAUDE.md", "CLAUDE.local.md", ".claude/**"].map((n) => `${clean}/${n}`) : ["CLAUDE.md", "CLAUDE.local.md", ".claude/rules/**"].map((n) => `${clean}/**/${n}`),
  };
}
