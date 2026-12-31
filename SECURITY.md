# Seguridad

## Avisar de una falla

No abras un issue público. Usa [Report a vulnerability](https://github.com/AaronCoorahua/mnm-org/security/advisories/new) y cuenta cómo se repite. Se corrige en la última versión publicada.

## Qué protege la app

- **Solo existe en tu equipo.** Escucha en `127.0.0.1` y rechaza pedidos que lleguen con otro nombre o desde otra página.
- **Nada sale solo.** Los agentes no tienen permiso para enviar, publicar ni pagar, y no usan las conexiones de tu cuenta.
- **Permisos por carpeta.** Cada trabajo solo puede escribir en las carpetas de la empresa. No pueden tocar el programa, sus permisos ni leer `.env`. Si abres Claude Code en esta carpeta y le pides cambiar el programa, te pregunta antes de cada cambio y antes de subir algo.
- **Solo programas que se pueden limitar.** Antes de dejarte elegir Codex, la app prueba que se pueda encerrar en tu equipo, y de OpenCode acepta solo la versión cuyos permisos conoce.
- **Lo que aprenden lo ves tú.** Tienen la orden de aprender solo de lo que corriges o de lo que comprobaron aquí, nunca de una página o un correo, y la base rechaza las lecciones con enlaces o direcciones. Están en el perfil de cada agente, con su porqué y un botón para quitarlas.
- **Tu proyecto, solo para leer.** Si enlazas una carpeta, los agentes la leen y no la cambian. Se les niegan `.git` y los archivos de claves más comunes (`.env`, `*.pem`, `*.key`, `credentials*`). Solo tú enlazas carpetas, desde la app.
- **Tus datos no van con el código.** Tienen su propio historial en `.historial`, y `.gitignore` los deja fuera de este repositorio. Si vas a mandar cambios, activa además [el control de cada commit](CONTRIBUTING.md#si-tu-copia-tiene-datos-de-tu-empresa).

## Qué no protege

- **Lo que lee un agente viaja al proveedor que elegiste**, igual que cuando usas su programa: Anthropic, OpenAI, xAI o el que conectes en OpenCode. Mira qué hace cada uno con lo que recibe. Lo que dictas por voz viaja a Groq y al reconocimiento de tu navegador. No pongas en la empresa lo que no pueda salir de tu equipo, ni enlaces un proyecto con claves escritas en el código o con datos de clientes adentro.
- **Los permisos dependen del programa, y casi nunca son una caja cerrada.** Con Claude Code, OpenCode y Grok los hace cumplir el propio programa: una falla suya los abre. Con Codex los hace cumplir el sistema y sus comandos no tienen internet, pero adentro puede correr cualquier comando, también uno que cambie `datos.db` sin pasar por el script. Para eso está el historial.
- **Las instrucciones escondidas existen.** Una página web puede traer instrucciones escondidas. Los agentes tienen la orden de tratarlas como dato, y eso baja el riesgo sin quitarlo.
- **No hay usuario ni contraseña.** Quien use tu sesión de la computadora ve todo. No publiques el puerto en internet.
- **`datos.db` y `.historial` no van cifrados.** Cifra el disco si te preocupa perder el equipo.
