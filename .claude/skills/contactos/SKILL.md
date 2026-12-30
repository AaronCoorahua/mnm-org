---
name: contactos
description: Decide a qué clientes se les escribe la semana que viene, qué día y por dónde, y mantiene la estrategia de ventas. Corre sola cada viernes.
argument-hint: "[algo que quieras tener en cuenta, o nada]"
disable-model-invocation: true
context: fork
agent: ventas
---
!`python scripts/org.py estado`

Los clientes:
!`python scripts/org.py lista clientes`

El plan:
!`python scripts/org.py lista tareas`

Arma los contactos. Pedido: $ARGUMENTS

1. **Mira qué pasó:** `python scripts/org.py lista actividad`. A quién se le escribió, quién contestó y a qué. Con menos de diez envíos no saques conclusiones.
2. **La estrategia vive en `ventas/estrategia.md`,** en una página como máximo. Si no existe, escríbela; si existe, cambia solo lo que aprendiste, con la fecha:
   - A qué clientes vamos primero y a cuáles no, y por qué.
   - Los caminos, del más cercano al más frío: presentación, alguien que nos escribió, gremio o evento, LinkedIn a mano, correo. Qué se dice en cada uno, en una frase.
   - Qué hacer si contestan que sí, que no, “mándame información”, “¿cuánto cuesta?” o nada. En frío no se insiste (`empresa/contacto.md`).
   - Las semanas que vienen, con el nombre de los clientes de cada una.
3. **Reparte la semana que viene,** y lo que queda de esta si faltan contactos en “Ritmo”: tantos clientes como diga la meta de “Clientes a los que se les escribió”, dos por día hábil, primero las de prioridad alta. Por cada día, una sola tarea que los nombre:
   `python scripts/org.py nueva tareas "Escribirles a A y B" --para ventas --pide ventas --inicio 2027-01-04 --fin 2027-01-05 --pedido "/correo A y B, primer contacto: un borrador distinto para cada uno. Ver ventas/fichas/…"`
   Empieza un día hábil antes de enviarse. A cada cliente ponle `--proximo_paso` y `--fecha_proximo` con el día en que se le escribe. No lo pongas dos veces: mira el plan.
4. **Que no se acaben:** si quedan menos de dos semanas de clientes con cómo escribirles, crea la tarea `/prospectar 8` con lo que buscas.
5. **Un camino que no sea un correo:** una tarea para Dirección cada semana, concreta y de menos de media hora: a quién pedirle una presentación, qué evento del gremio, a qué persona de un cliente de la lista agregar en LinkedIn y con qué frase. En `--pedido`, el enlace y el texto listo.

No redactes los correos ahora.

Responde en menos de 120 palabras: a quiénes y qué días, por qué esos primero, y lo único que necesitas de Dirección.
