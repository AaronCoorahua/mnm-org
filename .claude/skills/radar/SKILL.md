---
name: radar
description: Busca novedades que le importen a un posible cliente y propone, como máximo, tres cosas que valgan la pena. Corre sola cada mañana.
argument-hint: "[un tema, o nada]"
disable-model-invocation: true
context: fork
agent: growth
---
Busca lo nuevo y propón. Pedido: $ARGUMENTS

1. Lee lo último de `growth/radar/` y corre `python scripts/org.py lista tareas`: no repitas algo ya propuesto ni una publicación que ya está en el plan o en `bandeja/`.
2. Busca lo de los últimos siete días, con hasta ocho búsquedas: lo que cambió en el oficio de nuestros clientes (normas, precios, herramientas, avisos de sus gremios), las preguntas que se repiten entre ellos, y lo que publicaron las empresas de `python scripts/org.py lista competencia`.
3. Quédate con lo que cambia algo en el trabajo de un cliente. Abre la fuente y comprueba la fecha. Una noticia sin fecha o sin fuente no entra.
4. Guarda todo lo que miraste, también lo descartado, en `growth/radar/AAAA-MM-DD.md`, con enlaces.

No redactes la publicación ni crees tareas: Dirección elige.

Responde en menos de 150 palabras. **Si no hay nada que valga la pena, una sola línea: “Hoy no hay nada nuevo que te sirva”.** Es una buena respuesta; rellenar no lo es. Si lo hay, hasta tres, la mejor primero:
- **Qué pasó**, en una frase, con su enlace y fecha.
- Por qué le importa a un cliente, en una frase.
- El comando entre comillas invertidas, para que lo pida con un toque: `/contenido` con el tema concreto, `/correo` con a quién y para qué, o `/producto` con la idea.
