---
name: producto
description: Ordena los pedidos de los clientes o convierte una idea en una ficha lista para construir.
argument-hint: "[idea o pedido, o nada para priorizar]"
disable-model-invocation: true
context: fork
agent: producto
---
Pedido: $ARGUMENTS

- **Sin pedido:** mira `python scripts/org.py lista pedidos` y ordénalos por cuántos clientes distintos lo pidieron y cuánto ayuda a la etapa. Recomienda uno, o ninguno.
- **Una idea:** comprueba en `producto/`, en los pedidos y en el proyecto (`empresa/proyectos.json`) si ya existe o si se descartó. Después escribe la ficha con la opción más pequeña y el encargo para copiar. Agrega o actualiza la fila en la tabla `pedidos`.

Si la idea no ayuda a la etapa actual, dilo primero y con claridad.
