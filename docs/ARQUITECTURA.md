# Cómo está hecho

Una app de Next.js que corre en tu equipo, un script de Python que guarda los datos y hace las cuentas, y Claude Code trabajando por detrás.

```mermaid
flowchart LR
  P[Tú] -->|pides y apruebas| A[App, app/]
  A -->|lanza un trabajo| C[Claude Code]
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
| `scripts/copia.py` | El historial de la empresa, un git aparte |
| `scripts/video.mjs` | De HTML a imágenes y MP4 |
| `.claude/agents/` | Quién es cada agente, con qué modelo y qué herramientas |
| `.claude/skills/` | Los comandos (`/correo`, `/plan`...) y la técnica que consultan |
| `CLAUDE.md` | Las reglas que leen todos |
| `plantillas/` | Con qué empieza una empresa nueva, y la de ejemplo |
| `empresa/`, `ventas/`, `growth/`, `finanzas/`, `operaciones/`, `producto/`, `bandeja/`, `semanas/`, `videos/`, `datos.db` | **Lo tuyo.** Se crea al abrir la app y no entra a este repositorio |

## Qué pasa cuando pides algo

1. La app guarda una versión de tu empresa y lanza `claude -p` con el agente que toca, sin las conexiones de tu cuenta y con permiso solo sobre las carpetas de la empresa.
2. Va leyendo lo que Claude escribe en su registro, y eso es lo que ves en vivo.
3. El agente deja un archivo o cambia datos con el script. Si es un borrador, pasa `revisar` antes de que lo veas.
4. Al terminar, la app guarda otra versión, mide cuánto usó de tu plan y adelanta las tareas que dependían de esa.

Usa tu sesión de Claude Code. Si hay una clave de la API en tu equipo, la quita antes de lanzar, para no gastar por ahí sin que lo sepas.

## El trabajo automático

Un reloj dentro de la app (`lib/servidor/reloj.ts`) revisa qué rutina o tarea ya toca. Está apagado al instalar. Topes: dos trabajos a la vez, 12 al día y 25 minutos cada uno.

## El Editor

Trabaja en una copia, en `app/.datos/editor`. Al terminar se corre `comprobar.mjs`. Si solo cambia lo que se ve, `cambio.mjs` lo pone cuando nadie está trabajando. Si toca datos o reglas, espera tu visto bueno. Si la versión nueva no abre, vuelve la anterior.

## Ajustes

| Variable | Para qué | Si no está |
|---|---|---|
| `PORT` | El puerto de la app | `4100` |
| `ORG_PYTHON` | Con qué Python corren los scripts | `python` en Windows, `python3` en los demás |
| `GROQ_KEY`, en `.env` | Dictar en vez de escribir | El micrófono avisa que falta |
