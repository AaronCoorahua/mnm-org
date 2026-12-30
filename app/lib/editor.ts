/** Lo que el Editor puede tocar y en qué va su cambio. El Editor modifica esta misma app en una copia; ponerlo en la de verdad lo decide lo que hay aquí, no él. */

/** Lo que está pasando con el cambio:
 * trabajando: el Editor todavía escribe. probando: ya terminó y se corren las pruebas. por_aprobar: toca algo delicado y espera tu visto bueno.
 * en_espera: aprobado; se pone cuando nadie esté trabajando. aplicando: la app se está reiniciando. fallo: no se puso. aplicado: ya está puesto y se puede deshacer. */
export type Fase = "trabajando" | "probando" | "por_aprobar" | "en_espera" | "aplicando" | "fallo" | "aplicado";
export type Cambio = { trabajo: string; fase: Fase; archivos: string[]; t: number; error?: string; /** Lo que se está poniendo es lo de antes. */ deshacer?: boolean };
/** Lo que ve la pantalla. `version` cambia cuando la app se vuelve a preparar. */
export type Editor = { cambio?: Cambio; toca: string[]; version: string };

/** Pantallas, textos, estilos, imágenes y la guía: se ponen solos al pasar las pruebas. */
const SOLO = /^(docs\/GUIA\.md$|app\/(app\/(?!api\/)|components\/|lib\/(?!servidor\/|puerta\.|editor\.)|public\/|pruebas\/))/;
/** Lo que controla al propio Editor, los permisos y los paquetes que se instalan. Se cambia a mano, en el código. */
const NUNCA = /^(\.claude\/|CLAUDE\.md$|scripts\/ui\/|app\/(cambio\.mjs|comprobar\.mjs|package(-lock)?\.json|proxy\.ts|lib\/(puerta|editor)\.ts|lib\/servidor\/(editor|taller|trabajos)\.ts|app\/api\/(editor|trabajos)\/))/;

export const prohibidos = (archivos: string[]) => archivos.filter((a) => NUNCA.test(a));
export const pideAprobar = (archivos: string[]) => archivos.some((a) => !SOLO.test(a));

const PARTES: [RegExp, string][] = [
  [/^scripts\/datos\.py$/, "cómo se guardan los datos"], [/^scripts\//, "las reglas y los controles"], [/^app\/(lib\/servidor|app\/api|instrumentation|next\.config)/, "cómo trabaja la app por dentro"],
  [/^abrir\.(cmd|sh)$|al-dia\.mjs$/, "cómo se abre la app"], [/^docs\//, "la guía"], [/^plantillas\//, "con qué empieza una empresa nueva"], [/^app\/pruebas\//, "las pruebas"], [/^app\/public\//, "las imágenes"], [/./, "las pantallas"],
];
/** Qué partes toca, con palabras. */
export const partes = (archivos: string[]) => [...new Set(archivos.map((a) => PARTES.find(([r]) => r.test(a))![1]))];

/** Con esto pendiente, un pedido nuevo tiene que esperar. */
export const pendiente = (c?: Cambio): c is Cambio => Boolean(c && c.fase !== "aplicado");
/** Ya nadie puede empezar: la app está por reiniciarse. */
export const porReiniciar = (c?: Cambio) => c?.fase === "en_espera" || c?.fase === "aplicando";
