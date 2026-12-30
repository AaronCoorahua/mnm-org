---
name: repartir
description: Dirección escribió algo al cerrar una tarea o en el historial de un cliente. Coordinación lo lee, lo anota donde va y lo que pide se lo da a quien le toca.
argument-hint: "[lo que escribió y dónde]"
disable-model-invocation: true
---
!`python scripts/org.py lista clientes`

El plan:
!`python scripts/org.py lista tareas`

Hoy es la fecha del sistema. Lo que acaba de escribir Dirección, y dónde (ya está guardado ahí, no lo copies otra vez):
$ARGUMENTS

Busca en cada texto lo que pide, lo que decidió y lo que cambia. Lo que solo cuenta ya quedó escrito. No lances agentes, no busques en la web y no redactes borradores.
1. **Pide algo, aunque sea de paso** (“también podrías…”, “sería bueno…”, “no sé a quién delegarlo”): créale una tarea a quien le toca, con `--pide manu`, `--inicio` hoy si se puede empezar ya y `--despues_de` la tarea donde lo escribió, si fue en una. En `--pedido`, el comando que sirva (`/prospectar 15 …`, `/correo …`, `/contenido …`) y sus palabras exactas. Si es grande, pártelo. Mira antes si ya existe: si existe, cámbiala.
2. **Lo que dijo cambia algo del plan** (ya no hace falta, no hay quien nos presente, dieron otra fecha): cambia esas tareas y el cliente: etapa, `proximo_paso` y `fecha_proximo`.
3. **Alguien nuevo escribió, contestó o quiere saber de nosotros:** tarea para `ventas`, hoy, con `--pedido "/llego` y sus palabras completas. No lo anotes tú: lo hace Ventas.
4. **Pidió un cliente algo o entró dinero:** a `pedidos` o a `caja`, si dijo cuánto y cuándo.
5. Lo que no entiendas, pregúntalo. No adivines.

Si no hay nada que hacer, responde solo “Nada por repartir.” Si lo hay, menos de 60 palabras: quién hace qué y desde cuándo, y lo que quede en duda. Sin números de tarea ni nombres de tablas.
