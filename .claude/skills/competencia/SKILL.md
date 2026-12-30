---
name: competencia
description: Revisa qué publicaron y qué cambiaron las empresas parecidas a la nuestra desde la última vez, y qué nos conviene hacer.
argument-hint: "[una empresa, un tema, o nada para revisarlas todas]"
disable-model-invocation: true
context: fork
agent: growth
---
Revisa a la competencia. Pedido: $ARGUMENTS

La lista: `python scripts/org.py lista competencia`. `parecido` es `directo` (vende lo mismo a los mismos clientes), `cercano` (les vende otra cosa a los mismos clientes) o `referente` (de otro lugar u oficio, del que aprender).

1. **Si la lista está vacía,** búscalas primero: hasta ocho, empezando por tu ciudad y tu país, según `empresa/negocio.md`, y luego el resto. Entra a la web de cada una antes de anotarla: que exista y haga eso de verdad.
2. **Por cada empresa,** busca lo publicado desde `ultima_revision` (si nunca se revisó, los últimos 90 días): publicaciones, blog, noticias, productos, precios, clientes que nombran y avisos de trabajo. No repitas lo que ya está en `growth/competencia/`.
3. **Solo lo público y sin iniciar sesión.** De LinkedIn, Instagram y Facebook se ve lo que muestre el buscador. Lo que no se pudo ver se dice: “no se pudo ver” no es “no publicó”. No escribas a nadie, no te registres ni pidas demos.
4. Guarda lo encontrado en `growth/competencia/AAAA-MM-DD.md`: empresa, fecha, qué dice con sus palabras y enlace. Lo que tú deduces va aparte y marcado como deducción. Sin fecha a la vista, escribe “sin fecha”.
5. Actualiza `ultima_revision` de las que sí revisaste.

Entrega, en menos de 250 palabras:
- **Qué hay de nuevo**, lo más importante primero, con enlace. Si no hay nada, dilo en una línea.
- **Qué les funciona**: solo si se ven reacciones o comentarios. Si no se ven, no lo supongas.
- **Qué haría yo**: una sola cosa, con su comando. Aprende de la idea, no copies el texto ni la imagen.
- **Qué no pude ver** y qué te convendría mirar a mano o pegarme aquí.
