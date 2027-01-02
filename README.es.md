<p align="center">
  <img src="docs/images/es/cover.webp" alt="MNM Org: tu empresa, con un equipo de agentes" width="100%">
</p>

<p align="center">
  <a href="https://github.com/AaronCoorahua/mnm-org/releases/latest"><img src="https://img.shields.io/github/v/release/AaronCoorahua/mnm-org?label=versión&color=D92D20" alt="versión"></a>
  <a href="https://github.com/AaronCoorahua/mnm-org/actions/workflows/check.yml"><img src="https://img.shields.io/github/actions/workflow/status/AaronCoorahua/mnm-org/check.yml?branch=main&label=pruebas" alt="pruebas"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-111113" alt="MIT"></a>
  <a href="docs/GUIDE.md#which-program-they-run-on"><img src="https://img.shields.io/badge/Claude%20Code%20%7C%20Codex%20%7C%20OpenCode%20%7C%20Grok-6B6B73" alt="Funciona con Claude Code, Codex, OpenCode y Grok"></a>
</p>

<p align="center">
  <a href="#un-mensaje-de-principio-a-fin">Cómo funciona</a> &nbsp;|&nbsp;
  <a href="#el-equipo">El equipo</a> &nbsp;|&nbsp;
  <a href="#instalar">Instalar</a> &nbsp;|&nbsp;
  <a href="docs/GUIDE.md">Guía</a> &nbsp;|&nbsp;
  <a href="README.md">English</a>
</p>

**MNM Org es una app que corre en tu computadora y le da a tu empresa un equipo de agentes.** Buscan clientes, escriben correos y publicaciones, llevan la caja y arman el plan de la semana. Tú lees, corriges y decides qué sale.

Es para quien lleva una empresa casi solo y ya paga Claude o ChatGPT. Usa ese mismo plan, sin claves de API ni otra suscripción.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/es/today-dark.webp">
  <img src="docs/images/es/today-light.webp" alt="La pantalla Hoy, con el equipo, lo que hay por revisar y el ritmo de la semana">
</picture>
</p>

<sub>Las capturas son de Tostaduría Nube Baja, una empresa inventada que viene incluida. La app está en español y en inglés.</sub>

## Un mensaje, de principio a fin

Un hotel te escribe para preguntar por tu café.

**1. Pegas el mensaje** en “Me escribió alguien”. Ventas agrega el hotel a tus clientes, escribe la respuesta y te la deja por revisar.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/es/draft-dark.webp">
  <img src="docs/images/es/draft-light.webp" alt="Un correo por revisar, con los botones Copiar texto, Ya lo envié, Editar y Pedir cambios">
</picture>
</p>

**2. Lo lees, lo copias y lo envías tú.** Tocas “Ya lo envié” y el cliente queda al día.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/es/customers-dark.webp">
  <img src="docs/images/es/customers-light.webp" alt="La tabla de clientes, con etapa, próximo paso y fecha">
</picture>
</p>

**3. Lo que sigue encuentra a quién le toca.** Cuando el hotel acepta probar, anotas hasta cuándo, qué tiene que cumplirse y quién decide, y Operaciones recibe la tarea de ponerlo en marcha. Cuando empieza a comprar, Finanzas recibe la suya.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/es/plan-dark.webp">
  <img src="docs/images/es/plan-light.webp" alt="El plan como tablero, con las tareas del equipo y las tuyas">
</picture>
</p>

**4. Recuerdan cómo te gusta.** Con `/learn`, lo que corregiste se vuelve lecciones cortas para la próxima: “los correos a hoteles, más cortos”. Las ves todas en el perfil de cada agente y quitas las que no quieras.

## El equipo

| | Agente | Qué hace | Pídeselo así |
|:-:|---|---|---|
| <img src="app/public/agents/coordinator.webp" width="48" alt=""> | **Coordinación** | Toma lo que quieres lograr y lo reparte, con fechas | `/plan ocho pedidos al mes para marzo` |
| <img src="app/public/agents/sales.webp" width="48" alt=""> | **Ventas** | Busca clientes, prepara mensajes y reuniones | `/prospect 5` |
| <img src="app/public/agents/growth.webp" width="48" alt=""> | **Growth** | Publicaciones, novedades y competencia | `/calendar` |
| <img src="app/public/agents/video.webp" width="48" alt=""> | **Video** | De una idea a un video corto | `/video cómo se tuesta un lote` |
| <img src="app/public/agents/finance.webp" width="48" alt=""> | **Finanzas** | La caja, los vencimientos y los precios | `/finance pagué 60 de Google hoy` |
| <img src="app/public/agents/operations.webp" width="48" alt=""> | **Operaciones** | Responde a tus clientes y pone en marcha a los nuevos | `/support` y el mensaje |
| <img src="app/public/agents/product.webp" width="48" alt=""> | **Producto** | Ordena lo que te piden y dice qué vale la pena construir | `/product entregas los sábados` |

También puedes escribir lo que necesitas con tus palabras, o usar los botones de la app. Los comandos se llaman igual en todos los idiomas: [míralos todos](docs/GUIDE.md#the-commands).

**Pueden trabajar solos,** con el horario que elijas. Viene apagado y tiene topes: dos trabajos a la vez, 12 al día y 25 minutos cada uno.

## Instalar

Necesitas cuatro cosas en tu computadora:

- [Claude Code](https://code.claude.com/docs/en/setup) con tu sesión iniciada y un plan de pago (Pro o Max). También sirven Codex, OpenCode y Grok Build: [cuál elegir](docs/GUIDE.md#which-program-they-run-on)
- [Node.js 22](https://nodejs.org) o más nuevo
- [Python 3.10](https://www.python.org/downloads/) o más nuevo
- [Git](https://git-scm.com)

**1. Bájalo**

```sh
git clone https://github.com/AaronCoorahua/mnm-org.git
cd mnm-org
```

**2. Ábrelo.** En Windows, doble clic en `start.cmd`. En macOS y Linux, corre `./start.sh`.

La primera vez instala lo que falta y tarda un par de minutos. Después abre en segundos, en `http://127.0.0.1:4100`.

**3. Elige tu idioma y cuéntales de tu empresa.** Toca **Contarlo** y di qué vendes, a quién, cuánto cuesta y qué quieres lograr. Todos los agentes lo leen antes de empezar.

¿Solo quieres mirar? Toca **Mirar con datos inventados** y quítalos cuando quieras.

**4. ¿Vendes un programa o una web?** Enlaza su carpeta en Equipo, Proyecto. Los agentes la leen para saber cómo funciona y no pueden cambiarla. [Cómo ordenar las carpetas](docs/GUIDE.md#linking-your-project).

<details>
<summary>Actualizar a una versión nueva</summary>

<br>

```sh
git pull
```

Cierra la app y vuelve a abrirla: se prepara sola. Si vienes de la 0.2.0 o de antes, tus carpetas y tablas pasan solas a nombres en inglés, y los originales quedan en `.before-0.3.0/`. Si git dice que hay conflictos, mira [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).

</details>

<details>
<summary>Dictar en vez de escribir (opcional)</summary>

<br>

Copia `.env.example` como `.env` y pon una [clave de Groq](https://console.groq.com/keys). Lo que dictas viaja a Groq y al reconocimiento de voz de tu navegador.

</details>

## Lo que puedes esperar

- **Nada sale solo.** No envían, no publican y no pagan. Lo que va a tus clientes espera tu revisión y lo mandas tú.
- **Las cuentas no las hace la IA.** Saldos, fechas y metas salen de un programa que da siempre lo mismo.
- **Si no lo saben, lo dicen.** Cada borrador pasa un control: un precio que no es tuyo o una cifra sin fuente se marcan antes de que lo leas.
- **Tus datos se quedan en tu equipo,** en archivos que puedes abrir, con su propio historial y fuera de este repositorio. Lo que un agente lee sí viaja al proveedor que elegiste, como cuando lo usas normalmente.

Antes de poner datos de clientes, lee [SECURITY.md](SECURITY.md), en inglés: dice qué protege y qué no.

## Lo que todavía no hace

- No se conecta a tu correo, tu calendario ni tus redes.
- Es para una persona en una computadora. No tiene usuarios ni contraseñas.
- Codex, OpenCode y Grok se probaron en Windows con un modelo simulado. Les falta uso de verdad; el más probado es Claude.
- No se ha probado en macOS. En Windows y Linux, sí.
- La guía y los demás documentos están solo en inglés.

## Preguntas

**¿Cuánto cuesta?** La app es gratis. Cada trabajo usa parte del plan que ya pagas. Con Claude, abajo a la izquierda ves cuánto.

**¿Tengo que saber programar?** No. Instalas los cuatro programas, copias dos líneas y abres un archivo. Desde ahí, todo está en la app.

**¿Puedo cambiar cómo trabaja un agente?** Sí. En su perfil agregas lo que solo vale en tu empresa y eliges con qué modelo trabaja.

## Más

| En inglés | |
|---|---|
| [Guía de uso](docs/GUIDE.md) | Cada pantalla, cada comando y el trabajo automático |
| [Si algo falla](docs/TROUBLESHOOTING.md) | No abre, un agente falla, recuperar algo borrado |
| [Cómo está hecho](docs/ARCHITECTURE.md) | Las piezas y dónde está cada cosa |
| [Cómo ayudar](CONTRIBUTING.md) | Preparar tu copia, sumar un comando o un idioma, mandar un cambio |
| [Cambios](CHANGELOG.md) | Qué trajo cada versión |

¿Encontraste un problema o tienes una idea? [Abre un issue](https://github.com/AaronCoorahua/mnm-org/issues/new/choose).

## Licencia

[MIT](LICENSE). Incluye skills de [Corey Haines](https://github.com/coreyhaines31/marketingskills), [Anthropic](https://github.com/anthropics/knowledge-work-plugins) y [GreenSock](https://github.com/greensock/gsap-skills), cada uno con [su licencia](THIRD-PARTY-SKILLS.md).

MNM Org es un proyecto independiente. No lo hace ni lo respalda Anthropic; Claude es una marca de Anthropic. Tampoco tiene relación con OpenAI, OpenCode ni xAI.
