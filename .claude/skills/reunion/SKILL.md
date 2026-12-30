---
name: reunion
description: Antes de una reunión, prepara la hoja con qué preguntar. Después, convierte tus notas en acuerdos, embudo y pedidos.
argument-hint: "[empresa] [antes, o pega tus notas]"
disable-model-invocation: true
---
Reunión: $ARGUMENTS

Lee `empresa/negocio.md`, `empresa/metas.md`, la fila del cliente (`python scripts/org.py lista clientes --busca nombre`) y su ficha.

**Si es antes**, escribe en la ficha y muestra una hoja de una página:
- qué queremos que pase al terminar (una cosa);
- cinco preguntas sobre lo que ya hacen hoy, no sobre lo que harían: la última vez que les pasó el problema, cuánto tardaron, quién se encarga, cada cuánto pasa, qué les costó;
- qué mostrar en cinco minutos, con un ejemplo inventado;
- la objeción más probable y qué responder, sin prometer lo que `negocio.md` dice que no está comprobado.

**Si es después** (hay notas o una transcripción):
- anota en `actividad` lo más importante que dijeron, con sus palabras (`--tipo reunion`);
- guarda las notas tal cual en la ficha, con fecha, y debajo los acuerdos: quién hace qué y para cuándo;
- actualiza etapa, `ultimo_contacto`, `proximo_paso` y `fecha_proximo`;
- anota cada pedido en la tabla `pedidos` con sus palabras textuales;
- separa lo que dijeron que hacen de lo que dijeron que harían: lo segundo no es evidencia;
- deja en `bandeja/` el correo de seguimiento y pásale el control.

Si no se entiende si es antes o después, pregunta.
