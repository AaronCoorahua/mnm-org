/** What is handed to a program that does not know this folder's commands, agents or CLAUDE.md. Pure: it takes texts. */

/** The header of a .claude file and what follows. */
export function splitFrontMatter(text: string): { data: Record<string, string>; body: string } {
  const t = text.replace(/\r\n/g, "\n"), [everything = "", header = ""] = /^---\n([\s\S]*?)\n---\n/.exec(t) ?? [];
  return { data: Object.fromEntries(header.split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()])), body: t.slice(everything.length).trim() };
}

/** A command as Claude expands it: with what was typed in its place and the result of its org.py queries already in. */
export function expand(skill: string, written: string, query: (args: string[]) => string): string {
  const { body } = splitFrontMatter(skill);
  const ready = body.replace(/^!`python scripts\/org\.py ((?:status|list [a-z_]+))`$/gm, (_, c: string) => query(c.split(" ")).trim());
  return ready.includes("$ARGUMENTS") ? ready.split("$ARGUMENTS").join(written) : written ? `${ready}\n\n${written}` : ready;
}

/** What changes because it is not Claude reading the instructions. */
export const HOW_TO_WORK = `## How you work here
The rules of this folder were written for Claude Code. You follow them all the same, with these differences:
- Where they say Read, Write, Edit, Grep or Glob, use your own tools to read, write and search. To search for text in the files or in the linked project: \`python scripts/org.py search "text"\`, with \`--in folder\` if you know where; \`--names yes\` searches by name, like \`"*.md"\`.
- In the console only the \`python scripts/org.py\` and \`node scripts/video.mjs\` commands your instructions mention will run, one per call: do not join them with ; or | or && and do not send the result to a file with >.
- You cannot launch another agent. If a step asks you to launch them, do each one's part yourself, one after another, reading their card in \`.claude/agents/<name>.md\` first. What does not fit today becomes a task for them.
- You open a technique by reading \`.claude/skills/<name>/SKILL.md\`.
- If something is denied, do not look for a way around it: go on with the rest and say so at the end.`;
