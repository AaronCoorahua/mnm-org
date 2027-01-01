#!/bin/sh
# Opens MNM Org on macOS and Linux.   ./start.sh          opens the app
#                                     ./start.sh stop     turns it off, if it was left running without a window
cd "$(dirname "$0")/app" || exit 1
export PORT="${PORT:-4100}"
URL="http://127.0.0.1:$PORT"
missing() { echo "$1 is missing. Install it from $2 and try again."; exit 1; }

if [ "$1" = stop ]; then
  [ -f .data/app.pid ] && kill "$(cat .data/app.pid)" 2>/dev/null && echo "Turned off." || echo "It was not running."
  exit 0
fi

command -v node >/dev/null || missing "Node.js 22 or newer" https://nodejs.org
command -v git >/dev/null || missing Git https://git-scm.com
python3 -c 'import sys; sys.exit(sys.version_info < (3, 10))' 2>/dev/null || missing "Python 3.10 or newer" https://python.org
# The agents write “python”; here it is called python3.
if ! command -v python >/dev/null; then
  mkdir -p .data/bin && ln -sf "$(command -v python3)" .data/bin/python
  export PATH="$PWD/.data/bin:$PATH"
fi

look() { [ "$1" = quiet ] || { command -v open >/dev/null && open "$URL"; } || { command -v xdg-open >/dev/null && xdg-open "$URL"; } || true; }
if node -e "fetch('$URL').then(() => process.exit(0), () => process.exit(1))"; then look "$1"; exit 0; fi
node installed.mjs || { echo "Installing what it needs, one moment..."; npm ci --no-audit --no-fund || exit 1; }
node up-to-date.mjs || { echo "Getting the new version ready, one moment..."; npm run build || exit 1; }
echo
echo "  Your team is at $URL"
echo "  Keep this window open while you use it. To turn it off: Ctrl + C."
echo
(sleep 3; look "$1") >/dev/null 2>&1 &
npm run start
