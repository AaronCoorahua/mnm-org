/** Qué cambió la persona en un texto, dicho corto, para que el agente aprenda de eso. */
const partir = (t: string) => t.replace(/\r/g, "").split(/\n+|(?<=[.!?…])\s+/).map((x) => x.trim()).filter(Boolean);
const corto = (t: string) => (t.length > 260 ? `${t.slice(0, 259).trimEnd()}…` : t);

/** “Quitó: … Puso: …” de cada parte distinta, o nada si solo cambió un espacio. */
export function loQueCambio(antes: string, despues: string): string | undefined {
  const a = partir(antes), b = partir(despues), n = a.length, m = b.length;
  if (n * m > 250_000) return undefined; // Un texto así de largo no es un borrador.
  const comun = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) comun[i][j] = a[i] === b[j] ? comun[i + 1][j + 1] + 1 : Math.max(comun[i + 1][j], comun[i][j + 1]);
  const cambios: string[] = [];
  let quito: string[] = [], puso: string[] = [];
  const cierra = () => {
    if (quito.length || puso.length) cambios.push([quito.length && `Quitó: “${corto(quito.join(" "))}”`, puso.length && `Puso: “${corto(puso.join(" "))}”`].filter(Boolean).join(" "));
    quito = []; puso = [];
  };
  for (let i = 0, j = 0; i < n || j < m;) {
    if (i < n && j < m && a[i] === b[j]) { cierra(); i++; j++; }
    else if (j >= m || (i < n && comun[i + 1][j] >= comun[i][j + 1])) quito.push(a[i++]);
    else puso.push(b[j++]);
  }
  cierra();
  return cambios.length ? cambios.slice(0, 6).join(" / ") : undefined;
}
