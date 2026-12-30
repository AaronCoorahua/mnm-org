# Si algo falla

### No abre, o dice que la app está apagada
Cierra la ventana de la app y vuelve a abrir `abrir.cmd` (o `./abrir.sh`). Si dice que el puerto está ocupado, usa otro: `PORT=4200 ./abrir.sh`, o en Windows `set PORT=4200` y luego `abrir.cmd` en la misma ventana.

### Quedó corriendo sin ventana
En macOS y Linux: `./abrir.sh apagar`. En Windows: abre el Administrador de tareas y termina “Node.js”. Si tienes otros programas con Node abiertos, ciérralos antes.

### Los agentes fallan apenas empiezan
Abre una terminal y escribe `claude`. Si no se reconoce, falta instalar Claude Code; si pide entrar, entra con tu cuenta. Si sale que llegaste al límite, espera: la barra de abajo a la izquierda dice cuánto queda.

### Un agente se queda pidiendo permiso
Abre `claude` una vez dentro de esta carpeta y acepta que confías en ella.

### “Falta Python”, pero está instalado
En Windows, vuelve a correr su instalador y marca “Add to PATH”. Si tienes varios, dile cuál: `ORG_PYTHON=/ruta/a/python3`.

### El Editor puso un cambio y la app no quedó bien
Toca “Deshacer” en esa conversación. Si la app no abre, vuelve al código de la versión que bajaste:

```sh
git stash        # guarda aparte lo que cambió; se recupera con “git stash pop”
```

Lo de tu empresa no se toca: no está en ese historial.

### Perdí o dañé algo de la empresa
Cada trabajo y cada cambio tuyo dejaron una versión:

```sh
git --git-dir=.historial --work-tree=. log --oneline               # qué versiones hay
git --git-dir=.historial --work-tree=. checkout VERSION -- ventas  # trae esa carpeta de vuelta
```

La base está en `copia/datos.sql`: trae ese archivo y corre `python scripts/org.py reponer`. La que tenías queda al lado, con la fecha.

### Actualicé con `git pull` y dice que hay conflictos
Cambiar un modelo, unas instrucciones o usar el Editor modifica archivos del programa. Guárdalos, actualiza y tráelos de vuelta:

```sh
git stash && git pull && git stash pop
```

¿No está aquí? [Cuéntalo en un issue](https://github.com/AaronCoorahua/mnm-org/issues/new/choose), sin datos de tus clientes.
