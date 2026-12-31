export type AgenteId = "manu" | "ventas" | "growth" | "video" | "finanzas" | "operaciones" | "producto";
export type Estado = "marcha" | "listo" | "fallo" | "detenido";
export type TipoPaso = "leyo" | "busco" | "internet" | "abrio" | "escribio" | "anoto" | "reviso" | "penso" | "dijo" | "pidio" | "otro";

export type Paso = { id: string; t: number; agente: AgenteId; tipo: TipoPaso; texto: string; detalle?: string; ruta?: string; fallo?: boolean };
export type Turno = { pedido: string; t: number; prompt?: string; pasos: Paso[]; respuesta?: string };

export type Trabajo = {
  id: string;
  agente: AgenteId;
  equipo: AgenteId[];
  pedido: string;
  inicio: number;
  fin: number;
  estado: Estado;
  ahora?: string;
  respuesta?: string;
  error?: string;
  archivos: string[];
  pasos: number;
  desdeApp: boolean;
  /** Empezó sin que nadie lo pidiera: por una rutina o porque le tocaba. */
  solo: boolean;
  /** Ya leíste lo que contestó. */
  visto: boolean;
};
export type TrabajoDetalle = Trabajo & { turnos: Turno[] };

export type Borrador = { archivo: string; fecha: string; datos: Record<string, string>; cuerpo: string; avisos?: string[] };
/** Algo que pasó con un cliente. `cliente` es su número. */
export type Actividad = { id: string; que: string; cliente: string; fecha: string; tipo: "nota" | "correo" | "mensaje" | "respuesta" | "llamada" | "reunion" | "etapa"; quien: Persona };
export type Cliente = Record<"id" | "empresa" | "id_fiscal" | "tipo" | "contacto" | "cargo" | "medio" | "origen" | "etapa" | "ultimo_contacto" | "proximo_paso" | "fecha_proximo" | "nota" | "prioridad" | "motivo_perdida", string> & { ficha?: string };
/** Un agente, o quien dirige la empresa: “direccion” es la persona que usa la app. */
export type Persona = AgenteId | "direccion";
export type EstadoTarea = "por_hacer" | "en_marcha" | "por_revisar" | "hecho";
export type Tarea = { id: string; tarea: string; para: Persona; pide: Persona; estado: EstadoTarea; inicio: string; fin: string; despues_de: string; pedido: string; /** Por qué, de quien la pidió. */ nota: string; /** Qué pasó, de quien la hizo. */ resultado: string; trabajo: string; terminada: string; creada: string; /** Su fecha importa: no se adelanta aunque lo anterior termine antes. */ fija: "no" | "si" };
/** Algo que se va a publicar. Su tarea la crea y la mueve scripts/datos.py. */
export type Pieza = Record<"id" | "gancho" | "fecha" | "canal" | "serie" | "idea" | "fuente" | "referencia" | "publicado" | "resultado" | "aprendimos" | "tarea", string> & { formato: "publicacion" | "video"; estado: "en_plan" | "idea" | "publicado" | "descartado" };
/** Cómo va la semana contra lo que nos propusimos. `listas` son las que ya tienen día. */
export type Ritmo = { que: string; van: number; meta: number; listas: number };
/** Algo que uno le dejó a otro: un archivo, un encargo o un texto por aprobar. */
export type Pase = { de: Persona; a: Persona; que: string; t: number; ruta?: string; trabajo?: string; tarea?: string };
export type Org = { /** El nombre de tu empresa. */ empresa: string; /** Ya contaste qué hace. */ presentada: boolean; /** Tiene puestos los datos inventados. */ ejemplo: boolean; modelos: Record<AgenteId, string>; tareas: Tarea[]; contenido: Pieza[]; ritmo: Ritmo[]; meta: string; hoy: string; bandeja: Borrador[]; enviados: Borrador[]; /** Todo lo que hoy se puede abrir. */ archivos: string[]; embudo: Cliente[]; /** Lo último primero. */ actividad: Actividad[]; etapas: string[] };
export type ArchivoInfo = { ruta: string; fecha: number };
export type AgenteDetalle = { /** Las instrucciones que trae. */ base: string; /** Las que le sumó la empresa. */ propias: string; archivos: ArchivoInfo[] };
/** Las carpetas de lo que vende la empresa, y las que se podrían enlazar. */
export type Proyectos = { enlazados: { ruta: string; nombre: string; /** Por qué hoy no se puede leer. */ motivo?: string }[]; cerca: { ruta: string; nombre: string }[] };
