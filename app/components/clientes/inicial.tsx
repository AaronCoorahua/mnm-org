const COLORES = ["#F04438", "#FB6514", "#12B76A", "#2E90FA", "#7A5AF8", "#EE46BC"];

/** La inicial de una empresa sobre un color que siempre es el mismo para ella. */
export function Inicial({ nombre, tam = 44 }: { nombre: string; tam?: number }) {
  const c = COLORES[[...nombre].reduce((s, x) => s + x.charCodeAt(0), 0) % COLORES.length];
  return <span aria-hidden className="grid shrink-0 place-items-center rounded-full font-semibold" style={{ width: tam, height: tam, fontSize: tam * 0.4, background: `color-mix(in oklab, ${c} 15%, var(--background))`, color: `color-mix(in oklab, ${c} 78%, var(--foreground))` }}>{nombre.charAt(0).toUpperCase()}</span>;
}
