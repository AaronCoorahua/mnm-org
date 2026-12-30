---
name: prospectar
description: Busca posibles clientes que valgan una conversación, con ficha y señal concreta de cada uno.
argument-hint: "[cuántos] [zona o tipo]"
disable-model-invocation: true
context: fork
agent: ventas
---
Busca posibles clientes que puedan probar lo que vendemos. Pedido: $ARGUMENTS (si no dice cuántos, 5).

1. Fuentes públicas: los gremios, directorios y zonas que dice `empresa/negocio.md` en “Dónde encontrar clientes”, la web de cada empresa, noticias y avisos de trabajo.
2. Descarta las que ya están en `python scripts/org.py lista clientes`.
3. Prefiere las que se parecen a “Para quién” en `empresa/negocio.md` y tienen una señal reciente: contratan a alguien para eso, abrieron un local, hablan del problema que resolvemos.
4. Ficha por empresa en `ventas/fichas/` y fila en la tabla `clientes` con etapa `por_escribir`, o `por_investigar` si no hallaste señal ni contacto público. Deja `ultimo_contacto` vacío.
5. Termina con `python scripts/org.py estado` y comprueba que no marque errores.

Entrega una tabla: empresa, señal con enlace, por dónde entrar y qué tan buena es (alta, media, baja) con el motivo. Di cuáles descartaste. Si encontraste menos de las pedidas, está bien: no rellenes.
