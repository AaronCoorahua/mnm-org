# Cambios

Aquí se anota lo que cambia en cada versión. El formato es el de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y los números siguen [SemVer](https://semver.org/lang/es/): mientras empiece por 0, una versión intermedia (0.2, 0.3) puede traer cambios que obliguen a ajustar algo.

## [Sin publicar]

## [0.2.0] - 2026-12-31

### Agregado
- **Más proveedores.** El equipo, o un solo agente, puede trabajar con Codex (tu plan de ChatGPT), OpenCode (más de 75 proveedores y modelos en tu equipo) o Grok Build, además de Claude. Se elige en Equipo, Proveedores. Se probaron en Windows con un modelo simulado: si algo falla con tu cuenta, cuéntalo en un issue.
- **Aprenden de ti.** Lo que corriges, pides cambiar o descartas se vuelve lecciones cortas por agente (`/aprender`). Se ven y se quitan en su perfil, y se quedan en tu empresa.
- **Se arreglan solos lo que pueden.** Con Automático encendido, vuelven a intentar lo que falló, corrigen una vez el borrador que no pasó el control y, si se acaba el cupo, esperan y siguen.
- Medir un experimento y pagar algo que vence ya crean su tarea. Al marcar hecha la del pago, queda pagado.
- `AGENTS.md`, para que cualquier programa encuentre las reglas de la carpeta.
- `python scripts/org.py buscar`: busca en la empresa y en los proyectos enlazados sin mostrar archivos de claves.
- Equipo, Proyecto: enlaza la carpeta de lo que vendes y los agentes la leen para saber qué hace y cómo se usa. No pueden cambiarla.
- En el perfil de cada agente puedes agregar lo que solo vale en tu empresa. Se suma a cómo trabaja, que viene con la app.
- Los videos y audios quedan fuera del repositorio, estén donde estén, y los agentes ya no pueden cambiar la plantilla común de `videos/base`.
- Control para quien manda cambios desde una copia con su empresa adentro: un commit con un cliente, tu firma o una clave no pasa. Se activa con `git config core.hooksPath .githooks`.

### Cambiado
- En el chat de Claude Code ya puedes pedir cambios a la app: pregunta antes de cada uno y antes de subir algo. Los agentes que lanza la app siguen sin poder.
- El modelo y las instrucciones de cada agente se guardan en `empresa/` y ya no en los archivos del programa: `git pull` no choca con ellos. Si en la 0.1.0 le cambiaste el modelo a Coordinación, elígelo otra vez.

### Quitado
- El Editor, el agente que cambiaba la app. Así tu copia queda igual al repositorio y `git pull` trae lo nuevo sin conflictos. Si tenía tareas, pasan a ser tuyas.
- El control que exigía, en un correo en frío, una frase para pedir que no le escriban más.

### Corregido
- `comprobar.mjs --todo` ya no puede empezar rutinas ni tareas si la carpeta tiene una empresa con el trabajo automático encendido.
- Si mueves o renombras la carpeta, las conversaciones anteriores siguen mostrando bien sus archivos.

## [0.1.0] - 2026-12-30

Primera versión.

### Incluye
- Siete agentes que preparan el trabajo (Coordinación, Ventas, Growth, Video, Finanzas, Operaciones y Producto) y un Editor que cambia la app cuando se lo pides.
- La app en tu equipo: Hoy, Plan (tablero y calendario), Clientes y Equipo, en claro y en oscuro.
- 21 comandos, los mismos en la app y en Claude Code.
- Trabajo automático con horario y topes, apagado al instalar.
- Control de cada borrador antes de que lo veas, y nada se envía solo.
- Datos en SQLite y archivos de texto, con historial propio separado del código.
- Primer uso guiado y una empresa inventada para probar.
- Windows, macOS y Linux.

[Sin publicar]: https://github.com/AaronCoorahua/mnm-org/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/AaronCoorahua/mnm-org/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/AaronCoorahua/mnm-org/releases/tag/v0.1.0
