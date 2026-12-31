# Seguridad

## Avisar de una falla

No abras un issue público. Usa [Report a vulnerability](https://github.com/AaronCoorahua/mnm-org/security/advisories/new) y cuenta cómo se repite. Se corrige en la última versión publicada.

## Qué protege la app

- **Solo existe en tu equipo.** Escucha en `127.0.0.1` y rechaza pedidos que lleguen con otro nombre o desde otra página.
- **Nada sale solo.** Los agentes no tienen permiso para enviar, publicar ni pagar, y no usan las conexiones de tu cuenta de Claude.
- **Permisos por carpeta.** Cada trabajo solo puede escribir en las carpetas de la empresa. No pueden tocar el programa, sus permisos ni leer `.env`. Si abres Claude Code en esta carpeta y le pides cambiar el programa, te pregunta antes de cada cambio y antes de subir algo.
- **Tu proyecto, solo para leer.** Si enlazas una carpeta, los agentes la leen y no la cambian. Se les niegan `.git` y los archivos de claves más comunes (`.env`, `*.pem`, `*.key`, `credentials*`). Solo tú enlazas carpetas, desde la app.
- **Tus datos no van con el código.** Tienen su propio historial en `.historial`, y `.gitignore` los deja fuera de este repositorio. Si vas a mandar cambios, activa además [el control de cada commit](CONTRIBUTING.md#si-tu-copia-tiene-datos-de-tu-empresa).

## Qué no protege

- **Lo que lee un agente viaja a Claude**, igual que cuando usas Claude Code. Lo que dictas por voz viaja a Groq y al reconocimiento de tu navegador. No pongas en la empresa lo que no pueda salir de tu equipo, ni enlaces un proyecto con claves escritas en el código o con datos de clientes adentro.
- **Los permisos son los de Claude Code, no una caja cerrada.** Una página web puede traer instrucciones escondidas. Los agentes tienen la orden de tratarlas como dato, y eso baja el riesgo sin quitarlo.
- **No hay usuario ni contraseña.** Quien use tu sesión de la computadora ve todo. No publiques el puerto en internet.
- **`datos.db` y `.historial` no van cifrados.** Cifra el disco si te preocupa perder el equipo.
