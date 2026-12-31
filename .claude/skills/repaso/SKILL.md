---
name: repaso
description: Coordinación revisa cada mañana si el equipo está avanzando hacia la meta, destraba lo parado y da trabajo a quien no tiene.
disable-model-invocation: true
---
!`python scripts/org.py estado`

El plan, con lo que logró cada uno (`resultado`):
!`python scripts/org.py lista tareas`

Lee `empresa/metas.md` y el `plan.md` más reciente de `semanas/`, si hay. No lances agentes ni busques en la web.

1. **¿Qué frena hoy el número de la etapa?** Una sola cosa. Si lo que se hizo esta semana no lo está moviendo, dilo.
2. **¿Vamos al ritmo?** “Ritmo” dice lo que falta esta semana y en el calendario. Si falta algo que un agente puede hacer, es tu primera tarea nueva: `/calendario` para growth, `/contactos` para ventas, si esa no corrió ya.
3. **Destraba:** una tarea que venció, que espera a otra ya innecesaria o que repite algo hecho: cámbiala. Lo que un agente dejó dicho que faltaba y nadie tomó, conviértelo en tarea. De un experimento que toca medir, un cliente sin próximo paso o un pago que vence sin tarea, crea la de quien le toca.
4. **Da trabajo:** como máximo tres tareas nuevas para hoy, solo si acercan el número y un agente puede hacerlas sin Dirección. Con `--pide manu`, el comando que sirva en `--pedido` y los datos que necesita. Si vamos al ritmo y no hay nada que valga la pena, ninguna.
5. No le crees tareas a Dirección para aprobar borradores. Si algo depende de él, elige lo que más destraba.

Responde en menos de 80 palabras: qué frena, qué puse en marcha y quién lo hace, y lo único que necesito de Dirección hoy. Sin números de tarea ni nombres de tablas.
