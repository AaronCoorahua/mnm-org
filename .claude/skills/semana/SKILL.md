---
name: semana
description: Cierra la semana que pasó y arma la siguiente con todos los agentes a la vez. Para el lunes o el viernes.
argument-hint: "[algo que quieras que tengan en cuenta]"
disable-model-invocation: true
---
!`python scripts/org.py estado`

Contexto de Dirección para esta semana: $ARGUMENTS

1. Lee `empresa/metas.md`, el plan (`python scripts/org.py lista tareas`) y la última carpeta de `semanas/`. Anota qué se prometió y qué se hizo.
2. Crea `semanas/AAAA-MM-DD/` con la fecha del lunes. Lanza **a la vez** ventas, growth, operaciones y finanzas; producto solo si hay pedidos nuevos de clientes. A cada uno le dices la meta, lo que quedó pendiente en su área y que escriba `semanas/AAAA-MM-DD/su-area.md` (máximo 200 palabras: qué pasó con datos, qué propone hacer, qué necesita de Dirección). En esta corrida no redactan borradores ni investigan a fondo: solo planean. Growth dice qué funcionó de lo publicado; ventas, quién contestó y quién sigue. Si un área no tiene datos ni nada que hacer, que lo diga en una línea.
3. **Lee tú los archivos**, no solo lo que te contestaron. Si dos se contradicen, dilo.
4. Escribe `semanas/AAAA-MM-DD/plan.md` y muéstralo:
   - **Cómo nos fue**: el número de la etapa, el ritmo de la semana pasada (lo publicado, lo escrito, lo conversado) y qué cambió. Sin adornos si no cambió nada.
   - **La semana, día por día**: qué se publica, a quién se le escribe y qué hace Dirección. Después, las tres cosas que más importan, en orden.
   - **Qué no se hace esta semana** y por qué.
   - **Tu decisión**: preguntas de sí o no, con tu recomendación.
   - **Qué aprendimos**: lo que funcionó o falló dos veces. Si le sirve a alguien la próxima vez, anótalo en `memoria`; si haría falta cambiar una regla, propón el texto exacto.
5. Pon el plan al día con el script: cambia fechas de las atrasadas, crea lo que falte y no repitas lo que ya está.
   - **Contenido y contactos** ya vienen puestos desde el viernes. Si “Ritmo” dice que falta algo de esta semana, crea hoy la tarea `/calendario` para growth o `/contactos` para ventas.
   - **Dirección tiene algo cada día hábil:** hasta cuatro cosas cortas, que juntas no pasen de hora y media. Una tarea suya de más de dos días se parte en pasos con fecha: el primero, esta semana.
   - **Operaciones** deja listo lo que hará falta apenas un cliente diga que sí. Finanzas, solo lo que vence.
   En tu respuesta di solo qué cambiaste.
