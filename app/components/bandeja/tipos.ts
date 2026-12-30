import type { AgenteId, Borrador } from "@/lib/tipos";

const TIPOS: Record<string, { texto: string; agente: AgenteId }> = {
  correo: { texto: "Correo", agente: "ventas" }, correo_frio: { texto: "Correo", agente: "ventas" }, propuesta: { texto: "Propuesta", agente: "ventas" }, mensaje: { texto: "Mensaje", agente: "ventas" }, publicacion: { texto: "Publicación", agente: "growth" }, soporte: { texto: "Respuesta", agente: "operaciones" },
};
export const tipoBorrador = (b: Borrador) => TIPOS[b.datos.tipo]?.texto ?? "Texto";
export const deQuien = (b: Borrador): AgenteId => TIPOS[b.datos.tipo]?.agente ?? "manu";
export const dato = (v?: string) => (v && !/^sin dato/i.test(v) ? v : "");
/** Dónde o a quién va. De una publicación, solo el canal: el resto lo dice el calendario. */
export const paraQuien = (b: Borrador) => (b.datos.tipo === "publicacion" ? dato(b.datos.para).split(/[,(]/)[0].trim() : dato(b.datos.para));
/** La dirección o el teléfono a donde se manda, sin el resto. Vacío si no hay ninguno. */
export const direccion = (v = "") => /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(v)?.[0] ?? /\+?\d[\d ]{7,}\d/.exec(v)?.[0] ?? "";
