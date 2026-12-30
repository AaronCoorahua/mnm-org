---
name: plan
description: Convierte un objetivo de Dirección en tareas con responsable, fechas y orden, dentro del plan de la empresa.
argument-hint: "[qué quieres lograr y para cuándo]"
disable-model-invocation: true
---
!`python scripts/org.py estado`

Tareas que ya existen:
!`python scripts/org.py lista tareas`

Objetivo de Dirección: $ARGUMENTS

1. Lee `empresa/metas.md` y `empresa/negocio.md`. Si el objetivo no ayuda a la etapa actual, dilo primero, en una línea, y sigue igual.
2. Trabaja hacia atrás desde el resultado: qué tiene que ser verdad el último día, y qué falta para eso. Entre tres y diez tareas. Cada una termina en algo que se puede mirar (un archivo, un correo en la bandeja, una respuesta), no en “avanzar” o “coordinar”.
3. Por cada tarea decide quién la hace, cuándo empieza y termina, y cuál va antes. Lo que solo puede hacer una persona (hablar con alguien, enviar, pagar, firmar) es de `direccion`. A Dirección, algo cada día hábil: hasta cuatro cosas cortas, que juntas no pasen de hora y media. Lo que tome más de dos días se parte. Sin domingos ni feriados del país. Si algo termina antes, lo que sigue se adelanta a ese día: ponle `--fija si` a lo que tenga que esperar su fecha, como medir un resultado o dar tiempo a una respuesta.
4. Créalas con `python scripts/org.py nueva tareas …`, en orden, con `--pide manu`. En `--pedido` escribe lo que el agente necesita para hacerla sin preguntarte; si existe un comando para eso, empieza con él (`/correo`, `/contenido`, `/video`, `/prospectar`, `/competencia`, `/producto`, `/finanzas`, `/radar`, `/seguimiento`, `/llego`). Lo que se publica va en el calendario (`python scripts/org.py nueva contenido …`), que crea sola su tarea. `/soporte` es solo para contestar un mensaje que mandó un cliente. A quien no respondió un correo en frío no se le vuelve a escribir (`empresa/contacto.md`). En las de `direccion`, `--pedido` dice qué hacer, paso por paso y en corto.
5. No lances ningún agente: cada tarea empieza sola el día que le toca, cuando termina la anterior. Las de Dirección frenan a las que dependen de ellas; dile cuáles son.

Responde en menos de 150 palabras: cuál es el camino en dos o tres frases, qué día estaría listo, qué es lo primero que le toca a Dirección y qué lo podría atrasar. Las tareas ya las ve en el tablero: no las repitas.
