---
name: contenido
description: Hace una publicación, un artículo o ideas de crecimiento para que los clientes nos encuentren.
argument-hint: "[tema, o ideas]"
disable-model-invocation: true
context: fork
agent: growth
---
Pedido: $ARGUMENTS

**Si dice “pieza” y un número,** está en el calendario: `python scripts/org.py lista contenido` te da su gancho, idea, fuente, referencia y fecha. Respeta el gancho salvo que el hecho no lo sostenga; si lo cambias, cámbialo también ahí. En la cabecera del borrador va `pieza: ese número`, y en `para`, solo el canal.

**Si pide ideas:** cinco como máximo, distintas de lo ya probado. Para cada una: por qué la haría un cliente, qué cuesta hacerla, qué número diría que funcionó. Recomienda una.

**Si pide una pieza** (o no pide nada: elige tú el tema más útil para un cliente esta semana):
1. Comprueba hoy cada hecho, cifra o norma en su fuente. Si no lo logras, no lo cites. Lo que digas que hace nuestro producto, compruébalo en el proyecto (`empresa/proyectos.json`).
2. Lee `empresa/voz.md`, lo que haya en `empresa/ejemplos/` y las dos últimas publicaciones de `bandeja/enviado/`: así quedaron después de que Dirección las corrigió. Escribe la pieza para LinkedIn salvo que pida otra cosa: la primera línea es el hecho, se puede leer en un minuto y termina donde termina el dato. Sin anuncio de la empresa al final.
3. Guárdala en `bandeja/` con `tipo: publicacion` y `fuentes`, y pásale el control.
4. Si nadie la ha puesto en el calendario, no la agregues tú: Dirección la publica cuando quiera.
5. Si es un formato o canal nuevo, agrega la fila en la tabla `experimentos`.

Entrega el texto, las fuentes, dónde más compartirla (`growth/estrategia.md`) y si daría para un video.
