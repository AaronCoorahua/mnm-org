---
name: empezar
description: Dirección cuenta qué hace su empresa y Coordinación deja escrito lo que el equipo necesita saber para trabajar.
argument-hint: "[qué vendes, a quién, cuánto cuesta y qué quieres lograr]"
disable-model-invocation: true
---
Lo que cuenta Dirección:
$ARGUMENTS

Déjalo escrito donde lo va a leer todo el equipo. No lances agentes, no busques en la web, no crees tareas ni clientes. Lo que ya estaba escrito y sigue siendo cierto, se queda.

1. **`empresa/negocio.md`:** lee el archivo y cambia cada “(por completar)” por lo que contó, con sus palabras. Lo que no dijo no lo adivines ni lo deduzcas: borra el “(por completar)” de esa parte, escribe “Sin dato.” y pon la pregunta exacta en “Por confirmar”. En “Qué se puede afirmar” va solo lo que dijo como hecho; una meta o un deseo va en “Qué todavía no”.
2. **`empresa/empresa.json`:** `nombre`; `moneda` como se escribe delante del monto (`$`, `S/`, `€`); `precios`, los montos que dijo, solo números; `impuesto`, el porcentaje si lo dijo, si no `0`; `palabras`, los nombres propios y términos del oficio que cuesta oír bien, separados por comas.
3. **`empresa/metas.md`:** la etapa donde está de verdad y su meta. Si ya vende, no la pongas a conversar. Un solo número de ahora.
4. **`empresa/voz.md`:** solo si dijo cómo quiere sonar.

Comprueba con `python scripts/org.py estado` que no marque errores.

Responde en menos de 80 palabras, sin nombres de archivos: qué entendiste, en dos frases que pueda corregir; hasta tres preguntas, las que más frenan al equipo; y por dónde empezaría, con un comando entre comillas invertidas (`/prospectar 5`, `/plan` con su meta o `/calendario`). Si vende un programa o una web y no existe `empresa/proyectos.json`, dile que enlace su carpeta en Equipo, Proyecto, para que el equipo sepa cómo se usa.
