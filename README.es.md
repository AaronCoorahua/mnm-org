<p align="center">
  <img src="docs/images/es/cover.webp" alt="MNM Org: tu empresa, con un equipo de agentes" width="100%">
</p>

<p align="center">
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/versión-0.3.0-D92D20" alt="Versión 0.3.0"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-111113" alt="Licencia MIT"></a>
  <img src="https://img.shields.io/badge/Windows%20%7C%20macOS%20%7C%20Linux-6B6B73" alt="Windows, macOS y Linux">
  <a href="docs/GUIDE.md#which-program-they-run-on"><img src="https://img.shields.io/badge/Claude%20Code%20%7C%20Codex%20%7C%20OpenCode%20%7C%20Grok-6B6B73" alt="Funciona con Claude Code, Codex, OpenCode y Grok"></a>
</p>

<p align="center">
  <a href="#instalar">Instalar</a> &nbsp;|&nbsp;
  <a href="#el-equipo">El equipo</a> &nbsp;|&nbsp;
  <a href="docs/GUIDE.md">Guía</a> &nbsp;|&nbsp;
  <a href="CHANGELOG.md">Cambios</a> &nbsp;|&nbsp;
  <a href="README.md">English</a>
</p>

**MNM Org es una app que corre en tu computadora y le da a tu empresa un equipo de agentes.** Buscan clientes, escriben correos y publicaciones, llevan la caja y arman el plan de la semana. Tú lees, corriges y decides qué sale.

Está hecha para quien lleva una empresa casi solo y ya paga Claude o ChatGPT. Usa ese mismo plan, sin claves de API ni otra suscripción.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/es/today-dark.webp">
  <img src="docs/images/es/today-light.webp" alt="La pantalla Hoy, con el equipo, lo que hay por revisar y el ritmo de la semana">
</picture>
</p>

<sub>Todas las capturas son de Tostaduría Nube Baja, una empresa inventada que viene incluida.</sub>

## Instalar

Necesitas:

- [Claude Code](https://code.claude.com/docs/en/setup) con tu sesión iniciada y un plan de pago (Pro o Max). También sirven Codex, OpenCode y Grok Build: [cuál elegir](docs/GUIDE.md#which-program-they-run-on)
- [Node.js 22](https://nodejs.org) o más nuevo
- [Python 3.10](https://www.python.org/downloads/) o más nuevo
- [Git](https://git-scm.com)

**1. Baja el proyecto**

```sh
git clone https://github.com/AaronCoorahua/mnm-org.git
cd mnm-org
```

**2. Ábrelo**

| Windows | macOS y Linux |
|---|---|
| Doble clic en `start.cmd` | `./start.sh` |

La primera vez instala lo que falta y tarda un par de minutos. Después abre en segundos, en `http://127.0.0.1:4100`.

**3. Elige el idioma y cuéntale de tu empresa**

Hoy te pregunta primero en qué idioma trabajas, español o inglés. Lo cambias cuando quieras, abajo a la izquierda.

Después, toca **Contarlo** y di qué vendes, a quién, cuánto cuesta y qué quieres lograr. Con eso todo el equipo trabaja para tu empresa: los comandos son iguales para todos, pero leen lo que contaste antes de empezar.

Si prefieres mirar antes, toca **Mirar con datos inventados** y quítalos cuando quieras.

**4. Enlaza tu proyecto, si vendes un programa o una web**

En Equipo, Proyecto, elige su carpeta. Los agentes la leen para saber cómo se usa y no la cambian. Es más fácil si las dos carpetas están juntas: [cómo ordenarlas](docs/GUIDE.md#linking-your-project).

<details>
<summary>Actualizar a una versión nueva</summary>

<br>

```sh
git pull
```

Cierra la app y vuelve a abrirla: se prepara sola. Si vienes de la 0.2.0 o de antes, tus carpetas y tablas pasan a nombres en inglés y los originales quedan en `.before-0.3.0/`. Si git dice que hay conflictos, mira [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).

</details>

<details>
<summary>Dictar en vez de escribir (opcional)</summary>

<br>

Copia `.env.example` como `.env` y pon una [clave de Groq](https://console.groq.com/keys). Lo que dictas viaja a Groq y al reconocimiento de voz de tu navegador.

</details>

## El equipo

| | Agente | Qué hace | Pruébalo con |
|:-:|---|---|---|
| <img src="app/public/agents/coordinator.webp" width="48" alt=""> | **Coordinación** | Le dices qué quieres lograr y lo reparte, con fechas | `/plan ocho pedidos al mes para marzo` |
| <img src="app/public/agents/sales.webp" width="48" alt=""> | **Ventas** | Busca clientes, prepara mensajes y reuniones | `/prospect 5` |
| <img src="app/public/agents/growth.webp" width="48" alt=""> | **Growth** | Publicaciones, novedades y competencia | `/calendar` |
| <img src="app/public/agents/video.webp" width="48" alt=""> | **Video** | De una idea a un video corto | `/video cómo se tuesta un lote` |
| <img src="app/public/agents/finance.webp" width="48" alt=""> | **Finanzas** | La caja, los vencimientos y los precios | `/finance pagué 60 de Google hoy` |
| <img src="app/public/agents/operations.webp" width="48" alt=""> | **Operaciones** | Responde a tus clientes y arranca a los nuevos | `/support` y el mensaje |
| <img src="app/public/agents/product.webp" width="48" alt=""> | **Producto** | Ordena lo que te piden y dice qué vale la pena | `/product entregas los sábados` |

Se pasan el trabajo entre ellos: cuando un cliente acepta probar, Operaciones recibe la tarea sola. Con qué modelo trabaja cada uno se elige en su perfil. Los nombres de los [comandos](docs/GUIDE.md#the-commands) están en inglés, y lo que les pides va en tu idioma. Son los mismos con cualquier programa.

## Cómo se ve un día

**Lees lo que prepararon.** Copias el texto, lo envías tú y marcas “Ya lo envié”. El cliente queda al día.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/es/draft-dark.webp">
  <img src="docs/images/es/draft-light.webp" alt="Un correo por revisar, con los botones Copiar texto, Ya lo envié, Editar y Pedir cambios">
</picture>
</p>

**Ves en qué va cada cliente** y qué toca hacer, con fecha.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/es/customers-dark.webp">
  <img src="docs/images/es/customers-light.webp" alt="La tabla de clientes, con etapa, próximo paso y fecha">
</picture>
</p>

**Mueves el plan.** Arrastra una tarea a “En marcha” y su agente empieza.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/es/plan-dark.webp">
  <img src="docs/images/es/plan-light.webp" alt="El plan como tablero, con las tareas del equipo y las tuyas">
</picture>
</p>

También pueden trabajar solos, con el horario que elijas. Viene apagado y tiene topes: dos trabajos a la vez, 12 al día y 25 minutos cada uno. Si algo falla lo intentan otra vez, y si se acaba el cupo esperan.

**Y van aprendiendo cómo te gusta.** Cuando corriges un borrador o pides un cambio, lo convierten en una lección corta que recuerdan la próxima vez. Las ves y las quitas en el perfil de cada agente, y se quedan en tu equipo.

## Lo que puedes esperar

- **Nada sale solo.** No envían, no publican y no pagan. Todo termina en una bandeja y lo mandas tú.
- **Las cuentas no las hace la IA.** Saldos, fechas y metas salen de un programa que da siempre lo mismo.
- **Si no lo saben, lo dicen.** Cada borrador pasa un control: un precio que no es tuyo o una cifra sin fuente se marcan antes de que lo leas.
- **Tus datos se quedan en tu equipo,** en archivos que puedes abrir. No entran a este repositorio y tienen su propio historial. Lo que un agente lee sí viaja al proveedor que elegiste, como cuando lo usas normalmente.

Antes de poner datos de clientes, lee [SECURITY.md](SECURITY.md): dice qué protege y qué no.

## Lo que todavía no

- No se conecta a tu correo, tu calendario ni tus redes.
- Es para una persona en una computadora. No tiene usuarios ni contraseñas.
- La guía y los demás documentos están en inglés. La app y los agentes, en español o en inglés.
- Cada trabajo gasta de tu cuenta. Con Claude, abajo a la izquierda ves cuánto.
- Codex, OpenCode y Grok son nuevos aquí: se probaron en Windows con un modelo simulado y falta uso de verdad.
- Es una versión 0.3. En macOS todavía no se ha probado; en Windows y Linux, sí.

## Más

| | |
|---|---|
| [Guía de uso, en inglés](docs/GUIDE.md) | Cada pantalla, cada comando y el trabajo automático |
| [Si algo falla, en inglés](docs/TROUBLESHOOTING.md) | No abre, un agente falla, recuperar algo borrado |
| [Cómo está hecho, en inglés](docs/ARCHITECTURE.md) | Las piezas y dónde está cada cosa |
| [Cómo ayudar, en inglés](CONTRIBUTING.md) | Preparar tu copia, sumar un comando, mandar un cambio |

## Licencia

[MIT](LICENSE). Incluye skills de [Corey Haines](https://github.com/coreyhaines31/marketingskills), [Anthropic](https://github.com/anthropics/knowledge-work-plugins) y [GreenSock](https://github.com/greensock/gsap-skills), cada uno con [su licencia](THIRD-PARTY-SKILLS.md).

MNM Org es un proyecto independiente. No lo hace ni lo respalda Anthropic; Claude es una marca de Anthropic. Tampoco tiene relación con OpenAI, OpenCode ni xAI.
