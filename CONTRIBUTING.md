# Cómo ayudar

Gracias por querer mejorar MNM Org. Para algo chico, manda el cambio directo. Para algo grande, abre antes un issue: así no trabajas en algo que quizá no entre.

## Preparar tu copia

```sh
git clone https://github.com/AaronCoorahua/mnm-org.git
cd mnm-org/app
npm ci
npm run dev        # http://127.0.0.1:4100
```

En Hoy, toca “Mirar con datos inventados” para trabajar con una empresa inventada. **No pruebes con datos de clientes reales.**

## Antes de mandar un cambio

```sh
npm run revisar              # tipos, reglas de código y pruebas
node comprobar.mjs --todo    # lo mismo, y además prepara la versión final
```

Tiene que terminar en “Todo bien.” Es lo mismo que corre en GitHub, en Windows y en Linux.

- Un cambio por pull request, lo más chico que lo resuelva entero.
- Si tocas una regla, un cálculo o los datos, agrega su prueba.
- Si se ve en pantalla, pon una captura en claro y otra en oscuro, y lee antes [scripts/ui/UI.md](scripts/ui/UI.md).
- Si cambia cómo se usa, ponlo en [docs/GUIA.md](docs/GUIA.md) y en “Sin publicar” de [CHANGELOG.md](CHANGELOG.md).

Dónde está cada cosa: [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Si programas con Claude Code

Abre esta carpeta y pídele el cambio en el chat. Te pregunta antes de tocar `app/` o `scripts/` y antes de subir algo. Los agentes que lanza la app no pueden.

Cómo actúa un agente va en `.claude/agents/` y `CLAUDE.md`, y le sirve a cualquier empresa. Lo que solo vale en la tuya va en `empresa/`.

Con Codex, OpenCode u otro programa también se puede: `AGENTS.md` los lleva a las mismas reglas.

## Si tocas los programas que mueven a los agentes

Los permisos de cada uno se arman en `app/lib/servidor/aislar.ts` y se prueban en `app/pruebas/motores.test.ts`. Si cambias algo ahí, pruébalo además con el programa de verdad: que lea la empresa, que no lea `.env` ni otra carpeta y que no escriba en `app/`. Para no gastar, apúntalo a un modelo simulado con `CODEX_BIN`, `OPENCODE_BIN` o `GROK_BIN`.

## Si tu copia tiene datos de tu empresa

Tus carpetas ya están en `.gitignore`. Para que tampoco se cuele el nombre de un cliente en un texto o en el código, activa el control, una sola vez:

```sh
git config core.hooksPath .githooks
```

Desde ahí, cada commit se compara con tus clientes, tu firma y tus claves, y si encuentra algo no pasa. Agrega lo que quieras cuidar en `empresa/privado.txt`, una cosa por línea. Los videos y audios no pasan nunca. Las imágenes no las sabe leer: haz las capturas con los datos inventados.

## Sumar un comando

1. Crea `.claude/skills/tu-comando/SKILL.md`. Copia uno parecido.
2. Agrégalo a `COMANDOS` en `app/lib/agentes.ts` y a la tabla de `docs/GUIA.md`.
3. Pruébalo con el ejemplo. Un comando prepara y deja el resultado en `bandeja/`; nunca envía, publica ni paga.

## Lo que no va a entrar

- Enviar, publicar o pagar sin que una persona lo apruebe.
- Correos en lote, o sacar datos de redes de forma automática.
- Guardar los datos de la empresa fuera de su equipo.

## Sacar una versión

Quien mantiene el proyecto cambia el número en `app/package.json`, pasa “Sin publicar” a la versión nueva en `CHANGELOG.md` y sube la etiqueta `vX.Y.Z`. GitHub publica la versión con esas notas.
