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

Los permisos de esta carpeta son para los agentes de la empresa, así que les prohíben tocar `app/` y `scripts/`. Para programar, ábrelo sin ellos:

```sh
claude --setting-sources user,local
```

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
