/** On start: creates the company files that are missing and, unless it is for development, starts the routines' clock. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await (await import("./lib/server/boot")).boot();
}
