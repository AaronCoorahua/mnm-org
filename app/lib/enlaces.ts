/** Un texto con enlaces escritos como [nombre](https://…), partido en trozos: los que tienen `url` son enlaces. */
export function trozos(t: string): { texto: string; url?: string }[] {
  const partes: { texto: string; url?: string }[] = [];
  let i = 0;
  for (const m of t.matchAll(/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g)) {
    if (m.index > i) partes.push({ texto: t.slice(i, m.index) });
    partes.push({ texto: m[1], url: m[2] });
    i = m.index + m[0].length;
  }
  if (i < t.length) partes.push({ texto: t.slice(i) });
  return partes;
}

const limpio = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Para pegar en un correo: el nombre queda como enlace. */
export const conEnlaces = (t: string) => trozos(t).map((x) => (x.url ? `<a href="${limpio(x.url)}">${limpio(x.texto)}</a>` : limpio(x.texto).replace(/\n/g, "<br>"))).join("");
/** Para pegar donde no hay enlaces, como un chat: la dirección va al lado. */
export const sinEnlaces = (t: string) => trozos(t).map((x) => (x.url ? `${x.texto}: ${x.url}` : x.texto)).join("");
