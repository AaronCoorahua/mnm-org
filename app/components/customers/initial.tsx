const COLORS = ["#F04438", "#FB6514", "#12B76A", "#2E90FA", "#7A5AF8", "#EE46BC"];

/** A company's initial on a color that is always the same for it. */
export function Initial({ name, px = 44 }: { name: string; px?: number }) {
  const c = COLORS[[...name].reduce((s, x) => s + x.charCodeAt(0), 0) % COLORS.length];
  return <span aria-hidden className="grid shrink-0 place-items-center rounded-full font-semibold" style={{ width: px, height: px, fontSize: px * 0.4, background: `color-mix(in oklab, ${c} 15%, var(--background))`, color: `color-mix(in oklab, ${c} 78%, var(--foreground))` }}>{name.charAt(0).toUpperCase()}</span>;
}
