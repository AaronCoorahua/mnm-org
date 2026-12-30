---
name: seguimiento
description: Prepara lo que toca con cada cliente que tiene un paso para hoy o que quedó en silencio.
argument-hint: "[un cliente, o nada]"
disable-model-invocation: true
context: fork
agent: ventas
---
!`python scripts/org.py estado`

Da seguimiento. Pedido: $ARGUMENTS (si no dice cuál, los que tienen un paso para hoy o atrasado, máximo tres, primero el más cercano a comprar)

Por cada uno:
1. Lee su fila, `python scripts/org.py lista actividad --cliente SU_NUMERO` y su ficha en `ventas/fichas/`.
2. Si ya hay un borrador para ese cliente en `bandeja/` o una tarea abierta en el plan, no hagas otro.
3. Decide qué toca:
   - **Ya conversamos:** deja en `bandeja/` un mensaje corto que retome lo que dijo, con sus palabras. Tipo `correo` o `mensaje`.
   - **Se le escribió en frío y no contestó:** no se insiste. Cambia el próximo paso por la mejor vía que quede (una presentación, un evento) o déjalo sin fecha y di por qué.
   - **Falta algo que solo sabe Dirección:** una tarea para `direccion` con la pregunta exacta.
4. Actualiza `proximo_paso` y `fecha_proximo`. No cambies la etapa: preparar un mensaje no es haberlo enviado.

Responde en menos de 100 palabras: una línea por cliente con lo que dejaste listo o lo que necesitas de Dirección.
