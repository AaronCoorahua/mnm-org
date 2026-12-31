const LOCAL = /^(127\.0\.0\.1|localhost):\d+$/;

/** Does the request come from the app itself? The host stops DNS tricks; the origin, orders from another website. */
export function isAllowed(method: string, host: string | null, origin: string | null, site: string | null): boolean {
  if (!host || !LOCAL.test(host)) return false;
  if (method === "GET" || method === "HEAD") return true;
  return origin === `http://${host}` && (site === null || site === "same-origin");
}
