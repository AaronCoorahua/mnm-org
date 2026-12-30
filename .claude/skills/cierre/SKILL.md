---
name: cierre
description: Dirección cuenta con sus palabras qué pasó hoy y Coordinación lo anota donde va.
argument-hint: "[qué pasó hoy]"
disable-model-invocation: true
---
!`python scripts/org.py lista clientes`

El plan:
!`python scripts/org.py lista tareas`

Hoy es la fecha del sistema. Lo que cuenta Dirección:
$ARGUMENTS

Anótalo donde va, con el script. No lances agentes, no busques en la web y no redactes borradores.
- **Habló con un cliente:** cambia `ultimo_contacto`, la etapa si de verdad avanzó, `proximo_paso` y `fecha_proximo`. Lo que dijeron, con sus palabras, va en `actividad`: `python scripts/org.py nueva actividad "..." --cliente "Nombre" --tipo llamada` (o reunion, respuesta, mensaje, nota), con `--fecha` si no fue hoy. Si se perdió, pon `motivo_perdida`.
- **Le escribió o le contestó alguien y hay que responderle:** tarea para `ventas`, hoy, con `--pedido "/llego` y lo que contó completo. Eso no lo anotes tú: lo hace Ventas.
- **Contó cómo le fue a una publicación o a un video:** en `contenido`, en `--resultado`, con sus números.
- **Terminó algo suyo:** marca como `hecho` esa tarea, solo si es de `direccion` y lo dijo con sus palabras. Lo que contó y le sirve al que sigue va en `--resultado`; la `nota` es de quien pidió la tarea.
- **Quedó en algo:** una tarea nueva con su fecha, de quien le toque. Mira antes si ya existe.
- **Entró o salió dinero:** a la tabla `caja`, si dijo cuánto y cuándo.
- **Un cliente pidió algo:** a la tabla `pedidos`, con sus palabras.
- **Lo que no entiendas o no tenga dónde ir,** no lo adivines: pregúntalo en tu respuesta.

Responde en menos de 80 palabras: qué anotaste, en una lista corta y con nombres de personas y empresas, no de tablas. Al final, lo primero que toca mañana. Si algo quedó sin anotar, dilo primero.
