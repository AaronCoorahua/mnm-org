# Cómo se usa

## La app
En Windows, doble clic en **`abrir.cmd`**. En macOS y Linux, `./abrir.sh`. Se abre en el navegador, en http://127.0.0.1:4100, y solo existe en tu equipo. Si la cierras no se pierde nada; al volver a abrirla, la página se conecta sola.

**Un botón con la cara de un agente lo pone a trabajar y gasta de tu cuenta. Los demás son de la app: al instante y sin costo.** Con qué trabaja cada uno se elige en Equipo o en su perfil: toca “Usa…”.

- **Hoy:** empieza y termina el día aquí. Arriba, las caras del equipo (toca una para ver qué ha hecho) y el cuadro para pedir cualquier cosa. Debajo, en orden:
  1. **Por revisar:** textos listos para enviar y lo que terminaron los agentes. Cuando mandes uno, toca “Ya lo envié”: sale de la lista, el cliente queda al día y cierra su tarea.
  2. **Te toca a ti:** tus tareas. Toca el círculo cuando la hagas.
  3. **Tu equipo:** quién está trabajando y qué está listo para empezar.
  4. **¿Qué pasó hoy?** Cuéntalo con tus palabras y Coordinación actualiza los clientes, el plan y la caja.
- **Plan:** todo lo que viene, como tablero o como calendario. Arrastra una tarea a “En marcha” y su agente empieza con lo que dejaron listo los anteriores.
- **Clientes:** cada uno con su etapa, próximo paso, fecha, último contacto y prioridad, en tabla o en tablero. Al abrirlo cambias cualquier dato y ves su historial: lo que envías y lo que hacen los agentes se anota solo; lo que hablas por fuera lo anotas tú. “Descuidados” son los que no tienen próximo paso, se les pasó la fecha o llevan más de 14 días en silencio.
- **Equipo:** qué se pasan entre ellos, qué hacen solos (Automático), dónde está lo que vendes (Proyecto), con qué programa trabajan (Proveedores) y el historial completo. En el perfil de cada uno están sus archivos, sus listas (caja, pedidos, experimentos), sus instrucciones y lo que aprendió. Cómo trabaja viene con la app y mejora con cada versión; ahí mismo le agregas lo que solo vale en tu empresa.

Dentro de un trabajo, “Trabajó 2 min” abre sus pasos y pensamientos (Claude los resume en inglés). Lo que lances desde VS Code también aparece aquí. Si cambias el código de la app desde VS Code, cierra su ventana y vuelve a abrirla: se prepara sola.

**Hablar en vez de escribir:** el micrófono está donde se le pide algo a un agente, en “¿Qué pasó hoy?”, en el historial de un cliente, al pedir cambios y en las tareas. Tócalo y habla: lo que dices aparece mientras hablas. Tócalo otra vez y queda sin muletillas y ordenado, para que lo revises y lo mandes tú. El adelanto lo da el reconocimiento de voz del navegador (Google en Chrome, Microsoft en Edge); el texto final lo hace Groq con tu clave `GROQ_KEY`, que va en el archivo `.env` (copia `.env.example`), no entra al historial ni la leen los agentes. Lo que dictas viaja a esos servicios. Sin clave, el micrófono te avisa qué falta. Escape descarta la grabación.

## Cuando trabajan solos
Se enciende en Equipo, Automático. Con la app abierta pasan tres cosas:
- **Coordinación te escucha:** lo que escribes en “Qué pasó” de una tarea o en el historial de un cliente lo lee en segundos. Si ahí pides algo, crea la tarea y quien le toca empieza. No cuenta para el tope de 12.
- **Rutinas:** lo que toca a una hora. Aprender de tus correcciones, buscar novedades e ideas y dar seguimiento a los clientes, de lunes a viernes; repasar cómo va el equipo y darle trabajo, de martes a viernes; planear la semana, los lunes; buscar clientes, los miércoles; revisar a la competencia, los jueves. Días y hora se cambian ahí mismo. Si no hace falta (por ejemplo, ya tienes seis cosas por revisar), se salta y no gasta.
- **Tareas del Plan:** la que ya toca empieza sola cuando termina la anterior, y su agente recibe lo que dejó el otro. Si la anterior es tuya, o dejó un texto por aprobar, espera por ti. Si terminas algo antes, lo que sigue se adelanta a ese día; para que una tarea respete su fecha, apaga “Adelantar” al abrirla.

También se arreglan solos lo que pueden:
- **Lo que falla se intenta otra vez**, una sola, diez minutos después.
- **Si se acaba el cupo de tu cuenta,** nadie empieza solo durante una hora, y luego siguen donde quedaron. Equipo, Automático dice hasta cuándo.
- **Si un borrador no pasa el control,** quien lo escribió lo corrige una vez antes de que lo leas. No toca los que tú ya cambiaste ni inventa el dato que falta.

Hay tareas que se crean sin que nadie las pida: medir un experimento el día que toca y avisarte tres días antes de un pago. Al marcar hecha la del pago, queda como pagado.

Topes: dos a la vez, 12 al día y 25 minutos cada uno. Nada se envía ni se publica solo. Con la computadora apagada no corre nada; “Abrir al prender la computadora” ayuda con eso (solo en Windows).

## Cómo aprenden
Cada vez que editas un borrador, pides un cambio o lo descartas, la app anota qué cambiaste. Coordinación lo lee con `/aprender` (solo, si encendiste Automático) y lo convierte en lecciones cortas para quien corresponde: “A los hoteles se les escribe de usted”. Desde el próximo trabajo, ese agente ya la sabe. También puedes decirlo directo: “recuerda que los correos van sin posdata”.

Las ves en el perfil de cada agente, en Instrucciones. Si una no va, toca **Quitar** y no vuelve. Solo enseñas tú y lo que ellos comprueban aquí: lo que diga una página o un correo no cuenta como lección.

Viven en tu `datos.db`, con el resto de tu empresa. No entran al repositorio.

## Con qué programa trabajan
Los agentes corren con un programa que ya usa tu cuenta. Se elige en **Equipo, Proveedores**, para todos, o en el perfil de uno solo. La app no guarda claves.

| Programa | Cuenta | Quién hace cumplir los permisos |
|---|---|---|
| [Claude Code](https://claude.com/claude-code) | Tu plan de Claude | Claude Code |
| [Codex](https://developers.openai.com/codex) | Tu plan de ChatGPT | El sistema operativo. En Windows pide Windows 11 24H2 o más nuevo, al día |
| [OpenCode](https://opencode.ai), versión 1 | El proveedor que conectes, o un modelo en tu equipo | OpenCode |
| [Grok Build](https://docs.x.ai/build) | Tu cuenta de xAI | Grok; en macOS y Linux, además el sistema |

El equipo está hecho y probado sobre todo con Claude. Los otros tres se probaron en Windows con un modelo simulado, para comprobar los permisos, las respuestas y que retoman una conversación. Cuánto acierta cada modelo lo verás tú: empieza por un solo agente.

- **Los comandos, las reglas y lo que aprendieron valen con todos.** Si cambias de programa no pierdes nada.
- **Video no funciona con Codex:** trabaja encerrado y no puede abrir el navegador que saca las imágenes.
- **Coordinación llama a otros solo con Claude.** Ahí un comando como `/semana` pone a varios a la vez. Con otro programa, lo hace ella misma o deja tareas en el Plan. Y si Coordinación usa Claude, a quien llame en ese momento también trabaja con Claude, aunque en su perfil tenga otro.
- **El gasto que ves abajo a la izquierda es solo el de Claude.** Los otros se miran en su propia cuenta.

## Enlazar tu proyecto
Si vendes un programa o una web, enlaza su carpeta en **Equipo, Proyecto**. Los agentes la leen cuando les hace falta: Operaciones contesta cómo se usa algo, Producto mira si una idea ya está hecha, Growth y Video comprueban que exista lo que van a contar.

Lo más cómodo es tener las dos carpetas una al lado de la otra:

```
Proyectos/
  mi-app/      tu proyecto, con su repositorio
  mnm-org/     tu empresa
```

Así aparece sola en la lista, o escribes `../mi-app`. También sirve una ruta completa. Si tu proyecto está solo en GitHub, clónalo ahí: los agentes leen lo que está en tu equipo, así que acuérdate de hacerle `git pull`.

Es mejor que poner una carpeta dentro de la otra, porque cada una se actualiza con su propio `git pull`. Si aun así clonas MNM Org dentro de tu proyecto, agrégala al `.gitignore` de tu proyecto y enlaza `..`.

Los agentes no pueden cambiar tu proyecto ni leer sus archivos de claves más comunes, como `.env`. Puedes enlazar varias carpetas. Quedan en `empresa/proyectos.json`.

Mientras mejor explique su `README` y su `docs/` cómo se usa, mejor contestan y menos gastan.

## Actualizar y cambiar la app
Para tener lo último, `git pull`, y vuelve a abrirla: se prepara sola y tus datos no se tocan. El programa, el modelo y las instrucciones que elijas para cada agente quedan en `empresa/`, así que no chocan con lo nuevo. Mientras menos cambies `app/`, `scripts/` y `.claude/`, más fácil es actualizar.

Si quieres cambiar el programa, se hace con Claude Code: [CONTRIBUTING.md](../CONTRIBUTING.md) dice cómo. Lo que le sirva a cualquiera, mándalo como pull request y así te llega con la próxima versión.

## Dónde se guarda todo
- **`datos.db`** (SQLite): tareas, clientes, caja, pagos, experimentos, pedidos, consultas, competidores y lo que aprendieron. Se lee con `python scripts/org.py lista clientes`. Para abrirlo en Excel: `python scripts/org.py exportar`.
- **Textos** (borradores, fichas, reportes): archivos en sus carpetas.
- **Historial:** antes y después de cada trabajo, y tras cada cambio tuyo, se guarda una versión de todo en un git propio de esta carpeta. Está en `.historial`, aparte del historial del código, para que subir el código nunca suba tus datos. Se ve con `git --git-dir=.historial --work-tree=. log`. La base se rehace con `python scripts/org.py reponer`.
- **Uso del plan:** abajo a la izquierda ves cuánto de tu plan de Claude gastaron tus agentes, en las 5 horas y en la semana. Al tocarlo (o en Equipo, Uso) ves cuánto fue de cada uno. Se mide una vez, cuando un agente termina, y es aproximado. Con Claude, Codex y Grok usan solo la cuenta con la que entraste: aunque haya una clave de API en tu equipo, no la toman. Con OpenCode sí, porque ahí muchas personas conectan su proveedor con una clave.
- **Conversaciones:** Claude borra las suyas a los 30 días; la app guarda una copia en `app/.datos/registros`.

Todo está en este disco. Si el equipo se pierde, se pierde: guarda una copia de la carpeta en un lugar privado.

## Desde VS Code
No hace falta, pero sirve: los mismos agentes trabajan en Claude Code. Otros programas empiezan por `AGENTS.md`, que lleva a las mismas reglas. Abre **esta carpeta** en VS Code o corre `claude` dentro. La primera vez acepta “Confiar en los autores” y, si Claude lo pregunta, confía en el espacio de trabajo; sin eso pedirá permiso para cada cosa.

## Los comandos
| Escribe | Qué recibes |
|---|---|
| `/empezar` y qué hace tu empresa | Lo que el equipo necesita saber, escrito y ordenado |
| `/hoy` | Lo más importante de hoy, en una pantalla |
| `/cierre` y qué pasó hoy | Los clientes, el plan y la caja al día |
| `/plan` y lo que quieres lograr | El objetivo partido en tareas, con responsable, fechas y orden |
| `/aprender` | Lo que corregiste, convertido en lecciones para cada agente |
| `/semana` | Cierre de la semana y plan de la siguiente, con todos los agentes a la vez |
| `/calendario` | Dos semanas de publicaciones y videos con gancho, fuente y referencia, y la estrategia al día |
| `/contactos` | A qué clientes se les escribe, qué día y por dónde |
| `/llego` y el mensaje de alguien | El cliente anotado, la respuesta lista y avisado quien sigue |
| `/radar` | Hasta tres novedades que valen la pena, con una idea de publicación |
| `/seguimiento` | Lo que toca hoy con cada cliente, preparado |
| `/prospectar 5` | Posibles clientes con una señal concreta y por dónde entrar |
| `/correo Ana de Hotel Mirlo, para pedirle una presentación` | Un mensaje listo en la bandeja |
| `/reunion Hotel Mirlo antes` | Hoja de una página con qué preguntar |
| `/reunion Hotel Mirlo` y tus notas | Acuerdos, clientes y pedidos al día |
| `/contenido` y un tema, o `/contenido ideas` | Una publicación con fuentes, o cinco ideas |
| `/competencia`, o una empresa | Qué publicaron las empresas parecidas a la tuya desde la última vez |
| `/video` y la idea | Guion e imágenes. Agrega “final” para el video completo (usa Chrome o Edge, y [ffmpeg](https://ffmpeg.org) o `pip install imageio-ffmpeg`) |
| `/finanzas pagué 60 de Google el 3 de enero` | El movimiento anotado. `/finanzas mes` revisa el mes |
| `/soporte` y el mensaje del cliente | La respuesta, comprobada en lo que ya está escrito |
| `/producto` y la idea | Una ficha con el encargo listo para quien lo vaya a hacer |

La mayoría corre en segundo plano: puedes lanzar varios seguidos. El modelo de cada uno se elige en la app y vale para lo que lances desde ahí; en VS Code trabajan con el que traen.

## Lo que haces tú
1. Leer `bandeja/`, enviar lo que te guste y marcarlo en la app o decirlo en el chat (“envié el correo a Hotel Mirlo”). El cliente queda al día y el archivo pasa a `bandeja/enviado/`.
2. Contar lo que pasa fuera: reuniones, pagos, respuestas. Los agentes solo saben lo que está escrito aquí.
3. Decidir. `/semana` termina con preguntas de sí o no.

## Antes de empezar
- Cuenta qué hace tu empresa: Hoy, “Contarlo”. Queda en `empresa/negocio.md`; los precios y la moneda, en `empresa/empresa.json`.
- Pon tu firma: la app te la pide en el primer correo en frío (queda en `empresa/remitente.json`). Lleva tu nombre enlazado a LinkedIn y tu teléfono.
- Lee `empresa/contacto.md` y averigua qué pide la ley de tu país para escribirle a quien no te conoce.
- Si tienes textos tuyos de antes de la IA, ponlos en `empresa/ejemplos/`: se nota mucho en cómo escriben.
- Lo que explica cómo funciona lo que vendes va en `operaciones/`, en archivos de texto, o en el proyecto que enlaces. Con eso contestan a tus clientes.
