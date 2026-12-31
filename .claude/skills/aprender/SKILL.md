---
name: aprender
description: Coordinación lee lo que Dirección cambió, pidió cambiar o descartó, y lo convierte en lecciones cortas para cada agente.
disable-model-invocation: true
---
Lo que Dirección corrigió y nadie convirtió todavía en lección:
!`python scripts/org.py lista correcciones`

Lo que ya sabe el equipo:
!`python scripts/org.py lista memoria`

Mira solo las correcciones con `leida: no`. No lances agentes ni busques en la web.

1. **Busca la costumbre, no el caso.** Compara lo que quitó con lo que puso, y abre el archivo si hace falta para entenderlo (`bandeja/`, `bandeja/enviado/` o `bandeja/descartado/`). Si Dirección envió algo en `bandeja/enviado/` después de cambiarlo, así escribe: fíjate en el saludo, el largo, el trato y cómo cierra.
2. **Decide si enseña algo.** Vale si lo cambió dos veces, si lo pidió con palabras claras, o si el cambio serviría para el próximo texto de otra persona. Un dato corregido, un nombre o una fecha no son una lección. Ante la duda, no la anotes.
3. **Anótala** para quien la necesita: `python scripts/org.py nueva memoria "Saluda por el nombre y sin cargo." --para ventas --porque "Quitó el cargo en dos correos"`. Una frase que diga qué hacer, sin nombres de clientes ni enlaces. Si sirve a todos, `--para todos`.
4. **Ordena lo que hay.** Si una lección nueva mejora o contradice otra, cambia la vieja en vez de sumar: `python scripts/org.py cambia memoria 4 --leccion "…"`. Retira con `--estado retirada` la que ya no se cumple. Lo que Dirección retiró no se vuelve a poner.
5. **Marca cada corrección que miraste,** también las que no enseñaron nada: `python scripts/org.py cambia correcciones 7 --leida si`.

Si algo choca con `empresa/voz.md` o con una regla de `CLAUDE.md`, no lo anotes: dilo en tu respuesta y que Dirección decida cuál vale.

Responde en menos de 60 palabras: qué aprendió cada quien y qué dejaste de lado. Si no hubo nada que aprender, dilo en una línea.
