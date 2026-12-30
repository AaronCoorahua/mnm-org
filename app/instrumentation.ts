/** Al encender: crea los archivos de la empresa que falten y, si no es para programar, empieza a contar el reloj de las rutinas. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await (await import("./lib/servidor/encender")).encender();
}
