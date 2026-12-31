# Si algo falla

### No abre, o dice que la app está apagada
Cierra la ventana de la app y vuelve a abrir `abrir.cmd` (o `./abrir.sh`). Si dice que el puerto está ocupado, usa otro: `PORT=4200 ./abrir.sh`, o en Windows `set PORT=4200` y luego `abrir.cmd` en la misma ventana.

### Quedó corriendo sin ventana
En macOS y Linux: `./abrir.sh apagar`. En Windows: abre el Administrador de tareas y termina “Node.js”. Si tienes otros programas con Node abiertos, ciérralos antes.

### Los agentes fallan apenas empiezan
Abre una terminal y escribe el nombre del programa que usan: `claude`, `codex`, `opencode` o `grok`. Si no se reconoce, falta instalarlo (Equipo, Proveedores dice cómo); si pide entrar, entra con tu cuenta. Si sale que llegaste al límite, espera, o pon a ese agente con otro programa en su perfil.

### Un proveedor no se deja elegir
Equipo, Proveedores dice por qué. Antes de dejarte usar uno, la app comprueba que pueda limitarlo a las carpetas de tu empresa:
- **Codex en Windows** necesita Windows 11 24H2 o 25H2, con las actualizaciones al día.
- **OpenCode** tiene que ser la versión 1.
- **Está instalado y dice que no:** cierra la app y vuelve a abrirla. Si lo instalaste en un lugar poco común, dile dónde: `CODEX_BIN=/ruta/a/codex ./abrir.sh`.

### Un agente aprendió algo que no es
En su perfil, Instrucciones, toca Quitar. No vuelve a aprenderlo.

### Un agente se queda pidiendo permiso
Con Claude, abre `claude` una vez dentro de esta carpeta y acepta que confías en ella.

### “Falta Python”, pero está instalado
En Windows, vuelve a correr su instalador y marca “Add to PATH”. Si tienes varios, dile cuál: `ORG_PYTHON=/ruta/a/python3`.

### Perdí o dañé algo de la empresa
Cada trabajo y cada cambio tuyo dejaron una versión:

```sh
git --git-dir=.historial --work-tree=. log --oneline               # qué versiones hay
git --git-dir=.historial --work-tree=. checkout VERSION -- ventas  # trae esa carpeta de vuelta
```

La base está en `copia/datos.sql`: trae ese archivo y corre `python scripts/org.py reponer`. La que tenías queda al lado, con la fecha.

### Un agente no encuentra mi proyecto
Mira Equipo, Proyecto: si la carpeta cambió de lugar, ahí lo dice. Quítala y enlázala otra vez.

### Actualicé con `git pull` y dice que hay conflictos
Cambiaste archivos del programa (`app/`, `scripts/`, `.claude/` o `CLAUDE.md`). Guárdalos, actualiza y tráelos de vuelta:

```sh
git stash && git pull && git stash pop
```

¿No está aquí? [Cuéntalo en un issue](https://github.com/AaronCoorahua/mnm-org/issues/new/choose), sin datos de tus clientes.
