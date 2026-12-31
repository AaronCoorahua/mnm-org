/** Conversations from before 0.3.0 mention commands, files and agents with their Spanish names. The logs are not touched: they are translated when read. */
import names from "./legacy.json" with { type: "json" };

const { commands, cli, folders, parts, files, people, tables } = names as unknown as Record<"commands" | "cli" | "folders" | "parts" | "files" | "people", Record<string, string>> & { tables: Record<string, { name: string }> };
const FOLDERS = Object.keys(folders).filter((x) => folders[x] !== x);
const COMMAND = new RegExp(`^/(${Object.keys(commands).join("|")})(?![\\w/.-])`);
const PATH = new RegExp(`(?<![\\w/.-])(?:${[...FOLDERS, "growth", "videos"].join("|")})/[\\w./{}-]*\\.(?:md|json|csv|txt|html|png|mp4|sql)\\b`, "g");

/** `/correo Ana` becomes `/email Ana`. */
export const newCommand = (t: string) => t.replace(COMMAND, (_, c: string) => `/${commands[c]}`);
/** `ventas/fichas/ana.md` becomes `sales/profiles/ana.md`, wherever it is in the text. Same rules as `new_path` in scripts/migrate.py. */
export const newPaths = (t: string) => t.replace(PATH, (p) => {
  const [first, ...rest] = p.split("/"), folder = folders[first], last = rest.pop()!;
  const inside = rest.map((x, i) => (folder === "product" && !i && x === "fichas" ? "specs" : parts[x] ?? x));
  const [stem, ...end] = last.split(".");
  const area = folder === "weeks" || (folder === "company" && inside[0] === "agents");
  return [folder, ...inside, area && people[stem] ? [people[stem], ...end].join(".") : files[last] ?? last].join("/");
});
/** `org.py lista clientes` becomes `org.py list customers`: enough to say what it did. */
export const newCall = (t: string) => t.replace(/(org\.py"? )(\w+)( \w+)?/g, (_, a: string, order: string, table = "") => `${a}${cli[order] ?? order}${table && ` ${tables[table.trim()]?.name ?? table.trim()}`}`);
/** `ventas` becomes `sales`. */
export const newPerson = (id: string) => people[id] ?? id;
