---
name: hoy
description: Qué hacer hoy en la empresa, en una pantalla. Estado del embudo, la caja, los vencimientos y lo que espera decisión.
disable-model-invocation: true
allowed-tools: Bash(python scripts/org.py *), Read
---
!`python scripts/org.py estado`

Lee `empresa/metas.md` y el archivo más reciente de `semanas/`, si hay. No lances agentes ni busques en la web.

Responde en menos de 150 palabras:
1. **Lo más importante de hoy**: una sola cosa, la que más acerca a la meta de la etapa. Si está en el plan, nómbrala como está ahí.
2. **Espera tu decisión**: lo que hay en la bandeja, con una recomendación por línea. Si no hay nada, no lo menciones.
3. **Ojo**: solo si algo venció o falta un dato que impide decidir.

Dirección ya ve en la app la lista de lo que le toca: no se la repitas, dile por cuál empezar y por qué.

Los números van tal como salen arriba, pero dichos en palabras: “tienes una conversación abierta”, nunca la clave del archivo (`conversacion: 1`). No rellenes con sugerencias genéricas.
