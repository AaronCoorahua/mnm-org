---
name: finanzas
description: Registra un ingreso o gasto, revisa el mes o responde una duda de dinero o precios.
argument-hint: "[pagué 60 de Google el 3 de enero | mes | pregunta]"
disable-model-invocation: true
context: fork
agent: finanzas
background: false
---
!`python scripts/org.py estado`

Pedido: $ARGUMENTS

- **Un movimiento:** agrégalo a la tabla `caja` (o a `por_pagar` si todavía no se paga) y confirma la fila escrita. Si falta el monto o la fecha, no la inventes: pregúntalo en tu respuesta.
- **“mes” o nada:** qué entró, qué salió, qué vence, cuánto alcanza y una recomendación. Si no hay movimientos, di qué cinco datos necesitas para empezar.
- **Una pregunta:** la respuesta primero, luego la cuenta, y qué parte es estimada.
