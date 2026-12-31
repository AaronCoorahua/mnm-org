/** A text with links written as [name](https://…), split into parts: those with `url` are links. */
export function chunks(t: string): { text: string; url?: string }[] {
  const splitFrontMatter: { text: string; url?: string }[] = [];
  let i = 0;
  for (const m of t.matchAll(/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g)) {
    if (m.index > i) splitFrontMatter.push({ text: t.slice(i, m.index) });
    splitFrontMatter.push({ text: m[1], url: m[2] });
    i = m.index + m[0].length;
  }
  if (i < t.length) splitFrontMatter.push({ text: t.slice(i) });
  return splitFrontMatter;
}

const cleaned = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** To paste into an email: the name stays as a link. */
export const withLinks = (t: string) => chunks(t).map((x) => (x.url ? `<a href="${cleaned(x.url)}">${cleaned(x.text)}</a>` : cleaned(x.text).replace(/\n/g, "<br>"))).join("");
/** To paste where there are no links, like a chat: the address goes next to it. */
export const withoutLinks = (t: string) => chunks(t).map((x) => (x.url ? `${x.text}: ${x.url}` : x.text)).join("");
