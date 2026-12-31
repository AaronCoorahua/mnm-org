# Cómo está hecho

Una app de Next.js que corre en tu equipo, un script de Python que guarda los datos y hace las cuentas, y Claude Code, u otro programa como él, trabajando por detrás.

```mermaid
flowchart LR
  P[Tú] -->|pides y apruebas| A[App, app/]
  A -->|lanza un trabajo| C[Claude Code, Codex, OpenCode o Grok]
  C -->|lee| E[empresa/]
  C -->|escribe borradores y fichas| B[bandeja/, ventas/, growth/...]
  C -->|cambia los datos| S[scripts/org.py]
  A -->|lee y cambia los datos| S
  S --> D[(datos.db)]
  S --> H[.historial]
```

## Tres ideas

1. **El modelo escribe, el código decide.** Saldos, fechas, ritmo, si un borrador pasa: eso lo contesta `scripts/org.py`, que da siempre lo mismo. Un agente no puede forzar un dato que no cuadra, porque la base lo rechaza.
2. **Nada sale sin una persona.** El trabajo termina en `bandeja/` y quien envía eres tú.
3. **El código y tu empresa no se mezclan.** Lo que está en este repositorio es igual para todos. Lo tuyo vive en carpetas que `.gitignore` deja fuera y tiene su propio historial.

## Las carpetas

| Dónde | Qué hay |
|---|---|
| `app/` | La app. `app/` rutas, `components/` pantallas, `lib/` reglas que también usa el navegador, `lib/servidor/` lo que corre en tu equipo, `pruebas/` |
| `scripts/org.py` | Las cuentas, el control de los borradores y el ejemplo |
| `scripts/datos.py` | Las tablas y qué acepta cada una (SQLite) |
| `scripts/buscar.py` | Buscar en la empresa y en los proyectos enlazados sin abrir archivos de claves |
| `scripts/copia.py` | El historial de la empresa, un git aparte |
| `scripts/privado.py` | Que nada de tu empresa entre en un commit |
| `scripts/video.mjs` | De HTML a imágenes y MP4 |
| `.claude/agents/` | Quién es cada agente, con qué modelo y qué herramientas viene. Lo que tu empresa le cambia va en `empresa/modelos.json` y `empresa/agentes/`, y la app lo junta al lanzarlo |
| `.claude/skills/` | Los comandos (`/correo`, `/plan`...) y la técnica que consultan |
| `CLAUDE.md` | Las reglas que leen todos. `AGENTS.md` lleva hasta ahí a los programas que no son Claude |
| `plantillas/` | Con qué empieza una empresa nueva, y la de ejemplo |
| `empresa/`, `ventas/`, `growth/`, `finanzas/`, `operaciones/`, `producto/`, `bandeja/`, `semanas/`, `videos/`, `datos.db` | **Lo tuyo.** Se crea al abrir la app y no entra a este repositorio |

## Qué pasa cuando pides algo

1. La app guarda una versión de tu empresa y lanza el programa que elegiste (`claude -p`, si no elegiste otro) con el agente que toca, sin las conexiones de tu cuenta y con permiso solo sobre las carpetas de la empresa. Los proyectos de `empresa/proyectos.json` los puede leer, sin cambiarlos.
2. Va leyendo lo que ese programa escribe en su registro, y eso es lo que ves en vivo.
3. El agente deja un archivo o cambia datos con el script. Si es un borrador, pasa `revisar` antes de que lo veas.
4. Al terminar, la app guarda otra versión, mide cuánto usó de tu plan (solo con Claude) y adelanta las tareas que dependían de esa.

Usa la sesión que ya tienes en ese programa. Si hay una clave de API en tu equipo, la quita antes de lanzar, para no gastar por ahí sin que lo sepas. La excepción es OpenCode, donde conectar un proveedor con su clave es lo normal.

## Los programas

Claude lee solo `CLAUDE.md`, las fichas y los comandos. A los demás la app les da lo mismo armado:

| Archivo, en `app/lib/` | Qué hace |
|---|---|
| `motores.ts` | La lista: nombre, cuenta, cómo se instala |
| `servidor/motores.ts` | Lo encuentra en tu equipo y comprueba que sus permisos sirvan. Si no sirven, no deja elegirlo |
| `servidor/encargo.ts` | Convierte un comando y las reglas en un solo encargo |
| `servidor/aislar.ts` | Traduce los permisos de `servidor/permisos.ts` a los de cada uno |
| `servidor/eventos.ts` | Traduce lo que escribe cada uno a los pasos que ves en la app |

Para sumar otro hacen falta esas cinco piezas y sus pruebas en `pruebas/motores.test.ts`. No entra uno que no pueda limitarse a las carpetas de la empresa.

## Lo que aprenden

1. Editar, pedir un cambio o descartar un borrador deja una fila en `correcciones`, con qué frase cambió (`lib/cambios.ts`).
2. `/aprender` las lee y anota en `memoria` lo que se repite o lo que dijiste con todas sus letras.
3. Al lanzar un agente, la app le suma sus lecciones activas a las instrucciones (`servidor/ajustes.ts`).

La base rechaza una lección repetida, una que retiraste y una con enlaces o correos: así lo que diga una página no se vuelve una orden permanente.

## El trabajo automático

Un reloj dentro de la app (`lib/servidor/reloj.ts`) revisa qué rutina o tarea ya toca. Está apagado al instalar. Qué se intenta otra vez, qué se corrige y cuándo se espera lo decide `lib/solo.ts`. Topes: dos trabajos a la vez, 12 al día y 25 minutos cada uno.

## Ajustes

| Variable | Para qué | Si no está |
|---|---|---|
| `PORT` | El puerto de la app | `4100` |
| `ORG_PYTHON` | Con qué Python corren los scripts | `python` en Windows, `python3` en los demás |
| `CLAUDE_BIN`, `CODEX_BIN`, `OPENCODE_BIN`, `GROK_BIN` | Dónde está cada programa. Con `CLAUDE_BIN=nadie` la app no puede lanzar agentes, para probarla | Los busca |
| `GROQ_KEY`, en `.env` | Dictar en vez de escribir | El micrófono avisa que falta |
