---
name: correo
description: Prepara un correo o mensaje para una persona o empresa y lo deja en la bandeja, listo para que lo envíes.
argument-hint: "[empresa o persona] [para qué]"
disable-model-invocation: true
context: fork
agent: ventas
---
Prepara este mensaje: $ARGUMENTS

Si nombra varias empresas, un borrador para cada una y escrito solo para esa empresa: si se pueden intercambiar los nombres, están mal.

1. Lee la ficha, la fila de la empresa y su historial (`python scripts/org.py lista actividad --cliente "Nombre"`): no pidas lo que ya contestaron ni repitas lo ya dicho. Si no hay ficha, investiga lo justo y créala.
2. Decide el tipo según `empresa/contacto.md`. Si nunca hablamos con ellos, es `correo_frio`. Antes de escribir en frío, di si hay un camino más cercano.
3. Lee `empresa/voz.md`, lo que haya en `empresa/ejemplos/` y los dos últimos de `bandeja/enviado/` del mismo tipo: así quedaron después de que Dirección los corrigió. Escribe como Dirección hablaría con esa persona: saludo por su nombre, por qué le escribes, qué hacemos en una frase, una petición fácil, cierre. Cercano, sin fórmulas de carta. Nada de tecnicismos, normas ni casos inventados en un primer correo, y nada de precios.
4. Léelo en voz alta, como si fueras quien lo recibe un lunes a las nueve. Lo que suene raro, rígido o a máquina, cámbialo. Piensa tres asuntos y deja el que tú abrirías.
5. En `para` va solo la dirección de correo (o el número, si es un mensaje), porque la app la copia tal cual. Si no la tienes, escribe “sin dato” y dilo en tu respuesta. El nombre va en `empresa` y en el saludo.
6. Guárdalo en `bandeja/` y pásale `python scripts/org.py revisar`. Corrige lo que marque; lo que dependa de un dato que solo tiene Dirección, déjalo dicho.

Entrega el texto completo, lo que marcó el control y qué hacer si contestan que sí, que no o nada. No marques la empresa como contactada: eso ocurre cuando Dirección confirme que lo envió.
