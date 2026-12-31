/** Qué puede leer un agente de una carpeta que no es la suya. Puro: recibe rutas y devuelve reglas de Claude Code. */
import path from "node:path";

/** Dónde escribe un agente, con el motor que sea. Lo demás de la carpeta solo se lee. */
export const ESCRIBE = ["ventas", "growth", "finanzas", "producto", "operaciones", "bandeja", "semanas", "videos"];
export const ESCRIBE_SUELTOS = ["empresa/negocio.md", "empresa/decisiones.md"];
/** Contar qué hace la empresa es lo único que deja a un agente escribir sus metas y sus precios: lo está dictando la persona. */
export const AL_EMPEZAR = ["empresa/metas.md", "empresa/empresa.json", "empresa/voz.md"];
/** Lo único que corre en la consola. `*` es cualquier cosa después. */
export const CORRE = [...["estado", "revisar *", "lectura *", "cuenta *", "buscar *", "lista *", "nueva *", "cambia *", "quita tareas *"].map((c) => `python scripts/org.py ${c}`), "node scripts/video.mjs *"];

/** Una ruta como la escriben las reglas de Claude: C:\Mis cosas pasa a //c/Mis cosas. */
export const comoRegla = (p: string) => "//" + p.replace(/\\/g, "/").replace(/^([A-Za-z]):/, (_, d: string) => d.toLowerCase()).replace(/^\//, "");
/** Si `hijo` está en `padre` o es la misma carpeta. */
export const dentro = (padre: string, hijo: string) => { const r = path.relative(padre, hijo); return r === "" || (r.split(path.sep)[0] !== ".." && !path.isAbsolute(r)); };

/** Por qué no se puede enlazar esa carpeta, dicho a la persona. Las rutas llegan completas y sin enlaces simbólicos. */
export function porQueNo(carpeta: string, org: string, casa: string, esRepo: boolean): string | undefined {
  if (dentro(org, carpeta)) return "Esa es la carpeta de MNM Org. Pon la de tu proyecto.";
  if (dentro(carpeta, casa) || path.parse(carpeta).root === carpeta) return "Ahí está todo lo de tu computadora. Pon solo la carpeta de tu proyecto.";
  if (dentro(carpeta, org) && !esRepo) return "Ahí hay más cosas además de tu proyecto. Pon solo su carpeta.";
  if (/[()[\]{}*?!,]/.test(carpeta)) return "Esa ruta tiene paréntesis, comas u otro signo que Claude no acepta. Cámbiale el nombre a la carpeta.";
}

/** Donde los proyectos suelen guardar claves. No las cubre todas: por eso SECURITY.md pide no tenerlas ahí. */
export const CLAVES = [".env", ".env.*", ".npmrc", "*.pem", "*.key", "*.p12", "*.pfx", "*.tfvars", "*.tfstate*", "credentials*", "service-account*", ".git/**", ".ssh/**", ".aws/**"];
/** Leer el proyecto, sin sus claves y sin cambiar nada. Su CLAUDE.md es para quien lo programa: si se cargara, el agente lo tomaría como órdenes. */
export function permisosDe(carpeta: string, org: string) {
  const r = comoRegla(carpeta), adentro = dentro(carpeta, org), limpia = carpeta.replace(/\\/g, "/");
  return {
    permitir: [`Read(${r}/**)`],
    negar: [...CLAVES.map((c) => `Read(${r}/**/${c})`), ...(adentro ? [] : [`Edit(${r}/**)`])],
    // Si MNM Org está dentro del proyecto, el CLAUDE.md de MNM Org sí se lee.
    sinCargar: adentro ? ["CLAUDE.md", "CLAUDE.local.md", ".claude/**"].map((n) => `${limpia}/${n}`) : ["CLAUDE.md", "CLAUDE.local.md", ".claude/rules/**"].map((n) => `${limpia}/**/${n}`),
  };
}
