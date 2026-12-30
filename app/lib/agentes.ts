import type { AgenteId, Persona } from "./tipos";

export type Comando = { id: string; agente: AgenteId; etiqueta: string; pista: string; obligatorio?: boolean; /** Tiene su lugar en Hoy: no se ofrece entre lo que se puede pedir. */ deHoy?: boolean };
export type Agente = { id: AgenteId; nombre: string; frase: string; color: string; carpetas: string[] };

export const AGENTES: Agente[] = [
  { id: "manu", nombre: "Coordinación", frase: "Le dices qué quieres lograr y lo reparte entre los demás, con fechas.", color: "#71717A", carpetas: ["empresa", "semanas"] },
  { id: "ventas", nombre: "Ventas", frase: "Encuentra clientes y prepara lo que vas a decirles.", color: "#F04438", carpetas: ["ventas"] },
  { id: "growth", nombre: "Growth", frase: "Escribe y prueba ideas para que te encuentren.", color: "#FB6514", carpetas: ["growth"] },
  { id: "video", nombre: "Video", frase: "Convierte una idea en un video corto.", color: "#7A5AF8", carpetas: ["videos"] },
  { id: "finanzas", nombre: "Finanzas", frase: "Lleva la caja y saca las cuentas contigo.", color: "#12B76A", carpetas: ["finanzas"] },
  { id: "operaciones", nombre: "Operaciones", frase: "Responde a los clientes y pone en marcha a los nuevos.", color: "#2E90FA", carpetas: ["operaciones"] },
  { id: "producto", nombre: "Producto", frase: "Decide qué vale la pena construir.", color: "#EE46BC", carpetas: ["producto"] },
  { id: "editor", nombre: "Editor", frase: "Cambia esta app cuando se lo pides tú.", color: "#EAAA08", carpetas: [] },
];

/** Lo que cada uno le pasa a otro. Está escrito igual en CLAUDE.md, que es lo que leen los agentes. */
export const ACUERDOS: { de: Persona; a: Persona; que: string }[] = [
  { de: "direccion", a: "manu", que: "Lo que quieres lograr" },
  { de: "manu", a: "ventas", que: "A quién buscar y para cuándo" },
  { de: "manu", a: "growth", que: "Qué queremos que se sepa" },
  { de: "manu", a: "finanzas", que: "Qué gasto hay que revisar" },
  { de: "ventas", a: "growth", que: "Las dudas que más repiten los clientes" },
  { de: "ventas", a: "producto", que: "Lo que piden los clientes" },
  { de: "ventas", a: "operaciones", que: "El cliente que va a empezar a probar" },
  { de: "growth", a: "video", que: "La publicación que vale un video" },
  { de: "growth", a: "ventas", que: "Quién comentó o escribió" },
  { de: "operaciones", a: "producto", que: "Las fallas que se repiten" },
  { de: "producto", a: "finanzas", que: "Cuánto cuesta atender a cada cliente" },
  { de: "finanzas", a: "manu", que: "Cuánto alcanza el dinero" },
  { de: "ventas", a: "direccion", que: "Correos por aprobar" },
  { de: "growth", a: "direccion", que: "Publicaciones por aprobar" },
  { de: "video", a: "direccion", que: "Videos por aprobar" },
  { de: "direccion", a: "editor", que: "Qué cambiar de esta app" },
  { de: "editor", a: "direccion", que: "El cambio ya probado" },
];

export const COMANDOS: Comando[] = [
  { id: "hoy", agente: "manu", etiqueta: "¿Por dónde empiezo?", pista: "", deHoy: true },
  { id: "cierre", agente: "manu", etiqueta: "Qué pasó hoy", pista: "", deHoy: true },
  { id: "repartir", agente: "manu", etiqueta: "Repartir lo que escribiste", pista: "", deHoy: true },
  { id: "repaso", agente: "manu", etiqueta: "Repaso del equipo", pista: "", deHoy: true },
  { id: "empezar", agente: "manu", etiqueta: "Contar qué hace mi empresa", pista: "Qué vendes, a quién, cuánto cuesta y qué quieres lograr en tres meses", obligatorio: true, deHoy: true },
  { id: "plan", agente: "manu", etiqueta: "Convertir un objetivo en plan", pista: "Tres clientes probando antes del 28 de febrero", obligatorio: true },
  { id: "llego", agente: "ventas", etiqueta: "Me escribió alguien", pista: "Pega el mensaje, o cuenta quién es y qué te dijo", obligatorio: true },
  { id: "prospectar", agente: "ventas", etiqueta: "Buscar clientes", pista: "3 de mi ciudad" },
  { id: "contactos", agente: "ventas", etiqueta: "Planear a quién escribirle", pista: "Algo que deba tener en cuenta, o déjalo vacío" },
  { id: "correo", agente: "ventas", etiqueta: "Escribir un correo", pista: "A quién y para qué", obligatorio: true },
  { id: "calendario", agente: "growth", etiqueta: "Planear el contenido", pista: "Algo que quieras que se note, o déjalo vacío" },
  { id: "contenido", agente: "growth", etiqueta: "Crear una publicación", pista: "Un tema, o déjalo vacío y elige Growth" },
  { id: "radar", agente: "growth", etiqueta: "Buscar novedades e ideas", pista: "Un tema, o déjalo vacío" },
  { id: "competencia", agente: "growth", etiqueta: "Ver a la competencia", pista: "Una empresa, o déjalo vacío para revisarlas todas" },
  { id: "video", agente: "video", etiqueta: "Hacer un video", pista: "Cuéntame la idea", obligatorio: true },
  { id: "reunion", agente: "ventas", etiqueta: "Preparar una reunión", pista: "Con quién. Si ya pasó, pega tus notas", obligatorio: true },
  { id: "seguimiento", agente: "ventas", etiqueta: "Dar seguimiento", pista: "Un cliente, o déjalo vacío para ver a quién le toca" },
  { id: "finanzas", agente: "finanzas", etiqueta: "Anotar o revisar dinero", pista: "Pagué 60 de Google hoy" },
  { id: "soporte", agente: "operaciones", etiqueta: "Responder a un cliente", pista: "Pega el mensaje que te mandó", obligatorio: true },
  { id: "producto", agente: "producto", etiqueta: "Evaluar una idea", pista: "Qué te gustaría construir" },
  { id: "semana", agente: "manu", etiqueta: "Planear la semana", pista: "Algo que deban tener en cuenta" },
];

export const agente = (id: string) => AGENTES.find((a) => a.id === id) ?? AGENTES[0];
/** Como `agente`, pero también sirve para ti. */
export const persona = (id: Persona) => (id === "direccion" ? { id, nombre: "Tú", frase: "Decides y das el visto bueno.", color: "var(--foreground)" } : agente(id));
export const PERSONAS: Persona[] = ["direccion", ...AGENTES.map((a) => a.id)];
export const comando = (id: string) => COMANDOS.find((c) => c.id === id);
/** “/correo Ana, para agradecerle” → el comando y lo que se escribió. */
export function separar(texto: string) {
  const m = /^\/([a-z]+)\b\s*([\s\S]*)$/.exec(texto.trim());
  const c = m && comando(m[1]);
  return c ? { comando: c, resto: m[2].trim() } : { comando: undefined, resto: texto.trim() };
}
