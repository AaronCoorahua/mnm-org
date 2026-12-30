const LOCAL = /^(127\.0\.0\.1|localhost):\d+$/;

/** ¿La petición viene de la propia app? El host corta el engaño por DNS; el origen, las órdenes desde otra web. */
export function permitida(metodo: string, host: string | null, origen: string | null, sitio: string | null): boolean {
  if (!host || !LOCAL.test(host)) return false;
  if (metodo === "GET" || metodo === "HEAD") return true;
  return origen === `http://${host}` && (sitio === null || sitio === "same-origin");
}
