import type { AgenteId } from "./tipos";

/** Las listas de la empresa, que viven en la base. La clave es el nombre con el que los agentes las citaban cuando eran archivos: esos enlaces abren la lista de ahora. */
export const LISTAS: Record<string, { tabla: string; de: AgenteId }> = {
  "ventas/embudo.csv": { tabla: "clientes", de: "ventas" },
  "growth/experimentos.csv": { tabla: "experimentos", de: "growth" },
  "growth/contenido.csv": { tabla: "contenido", de: "growth" },
  "growth/competencia.csv": { tabla: "competencia", de: "growth" },
  "finanzas/caja.csv": { tabla: "caja", de: "finanzas" },
  "finanzas/por_pagar.csv": { tabla: "por_pagar", de: "finanzas" },
  "operaciones/soporte.csv": { tabla: "soporte", de: "operaciones" },
  "producto/pedidos.csv": { tabla: "pedidos", de: "producto" },
  "empresa/tareas.csv": { tabla: "tareas", de: "manu" },
};

/** Dónde está hoy un archivo que citó un agente, o nada si ya no existe. Un borrador cambia de carpeta al enviarlo o descartarlo. */
export function hallar(ruta: string, hay: string[] = []): string | undefined {
  const n = /^bandeja\/([^/]+)$/.exec(ruta)?.[1];
  return [ruta, ...(n ? [`bandeja/enviado/${n}`, `bandeja/descartado/${n}`] : [])].find((r) => hay.includes(r));
}
