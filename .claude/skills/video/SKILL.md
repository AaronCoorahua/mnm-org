---
name: video
description: Hace un video corto, del guion a las imágenes fijas, y el archivo final si lo pides.
argument-hint: "[idea] [vertical u horizontal] [final]"
disable-model-invocation: true
context: fork
agent: video
---
Video: $ARGUMENTS

**Si dice “pieza” y un número,** está en el calendario: `python scripts/org.py lista contenido` te da su gancho, idea, fuente, referencia y fecha. El gancho es lo primero que se lee. Ese video **sí se termina completo**: después de revisar las imágenes, genera el final y deja en `bandeja/` el texto que lo acompaña, de 20 a 60 palabras según `empresa/voz.md`, con `tipo: publicacion`, `para` (el canal), `pieza: ese número`, `adjunto: videos/tema/tema.mp4` y `fuentes`. Pásale el control. Lo que se afirma en pantalla tiene que tener su fuente en la pieza.

Salvo que diga otra cosa: vertical, 20 a 30 segundos, una sola idea, y se entiende sin sonido.
Llega hasta las imágenes fijas revisadas. Genera el video completo solo si el pedido dice “final” o es una pieza del calendario.
Entrega el guion con tiempos, las rutas completas de las imágenes y qué cambiarías.
