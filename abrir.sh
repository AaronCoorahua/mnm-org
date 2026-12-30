#!/bin/sh
# Abre MNM Org en macOS y Linux.   ./abrir.sh          abre la app
#                                  ./abrir.sh apagar   la apaga, si quedó corriendo sin ventana
cd "$(dirname "$0")/app" || exit 1
export PORT="${PORT:-4100}"
URL="http://127.0.0.1:$PORT"
falta() { echo "Falta $1. Instálalo desde $2 y vuelve a intentarlo."; exit 1; }

if [ "$1" = apagar ]; then
  [ -f .datos/app.pid ] && kill "$(cat .datos/app.pid)" 2>/dev/null && echo "Apagada." || echo "No estaba corriendo."
  exit 0
fi

command -v node >/dev/null || falta "Node.js 22 o más nuevo" https://nodejs.org
command -v git >/dev/null || falta Git https://git-scm.com
python3 -c 'import sys; sys.exit(sys.version_info < (3, 10))' 2>/dev/null || falta "Python 3.10 o más nuevo" https://python.org
# Los agentes escriben “python”; aquí se llama python3.
if ! command -v python >/dev/null; then
  mkdir -p .datos/bin && ln -sf "$(command -v python3)" .datos/bin/python
  export PATH="$PWD/.datos/bin:$PATH"
fi

mirar() { [ "$1" = callado ] || { command -v open >/dev/null && open "$URL"; } || { command -v xdg-open >/dev/null && xdg-open "$URL"; } || true; }
if node -e "fetch('$URL').then(() => process.exit(0), () => process.exit(1))"; then mirar "$1"; exit 0; fi
[ -d node_modules ] || { echo "Instalando, solo esta vez..."; npm ci --no-audit --no-fund || exit 1; }
node al-dia.mjs || { echo "Preparando la versión nueva, un momento..."; npm run build || exit 1; }
echo
echo "  Tu equipo está en $URL"
echo "  Deja esta ventana abierta mientras lo uses. Para apagarlo: Ctrl + C."
echo
(sleep 3; mirar "$1") >/dev/null 2>&1 &
npm run start
