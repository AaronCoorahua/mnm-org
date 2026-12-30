"""El historial de la empresa: un git aparte, en .historial, solo en este equipo. Guarda los textos, el código y la base como texto.

Va separado de .git a propósito: tus clientes y tu caja nunca entran al repositorio del código, así que subirlo a GitHub no los publica.

  python scripts/org.py guardar "Qué cambió"     lo hace la app sola después de cada trabajo y de cada cambio tuyo
  python scripts/org.py reponer                  rehace datos.db desde copia/datos.sql; la que había queda al lado, con la fecha
"""
from __future__ import annotations

import sqlite3
import subprocess
from datetime import datetime
from pathlib import Path

import datos

# Lo que no debe quedar en el historial va aquí. El .gitignore no sirve para esto: ahí está justo lo que aquí sí se guarda.
FUERA = [".env", ".env.*", ".historial", "app/node_modules", "app/.next", "app/.datos", "app/*.tsbuildinfo", "**/__pycache__", "datos.db*", "exportado", "videos/**/*.mp4", "videos/**/imagenes", "videos/**/hoja.png"]


def _git(raiz: Path, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", f"--git-dir={raiz / '.historial'}", f"--work-tree={raiz}", "-c", "user.name=MNM Org", "-c", "user.email=org@local", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=", "-c", "core.autocrlf=false", *args],
                          cwd=raiz, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60)


def guardar(mensaje: str, raiz: Path = datos.RAIZ) -> bool:
    """Deja una versión de todo. Devuelve False si no había nada nuevo."""
    if not (raiz / ".historial").exists():
        _git(raiz, "init", "-q", "-b", "historial")
    (raiz / "copia").mkdir(exist_ok=True)
    with datos.abrir(raiz) as c:
        texto = "\n".join(c.iterdump()) + "\n"
    (raiz / "copia/datos.sql").write_text(texto, encoding="utf-8", newline="\n")
    r = _git(raiz, "add", "-A", "-f", "--", ".", *(f":(exclude,glob){x}" for x in FUERA))
    if r.returncode == 0:
        if _git(raiz, "diff", "--cached", "--quiet").returncode == 0:
            return False
        r = _git(raiz, "commit", "-q", "-m", " ".join(mensaje.split())[:200] or "Cambios")
    if r.returncode:
        raise ValueError(f"No pude guardar el historial: {r.stderr.strip()[-300:]}")
    return True


def reponer(raiz: Path = datos.RAIZ) -> None:
    texto = (raiz / "copia/datos.sql").read_text(encoding="utf-8")
    nueva, actual = raiz / "datos.nueva.db", raiz / "datos.db"
    nueva.unlink(missing_ok=True)
    c = sqlite3.connect(nueva)
    c.executescript(texto)
    c.close()
    if actual.exists():
        actual.rename(raiz / f"datos.db.{datetime.now():%Y%m%d-%H%M%S}")
    nueva.rename(actual)


def probar(raiz: Path) -> None:
    antes = datos.leer("caja", raiz)
    (raiz / ".env").write_text("CLAVE=prueba", encoding="utf-8")
    (raiz / ".gitignore").write_text("caja.md\nmodulos/\n", encoding="utf-8")  # el del código ignora los datos; el historial, no
    (raiz / "caja.md").write_text("x", encoding="utf-8")
    (raiz / "app/node_modules/a").mkdir(parents=True)
    (raiz / "app/node_modules/a/b.js").write_text("x", encoding="utf-8")
    assert guardar("Primera", raiz) and not guardar("Nada nuevo", raiz)
    with datos.abrir(raiz, escribe=True) as c:
        c.execute("DELETE FROM caja")
    assert not datos.leer("caja", raiz)
    reponer(raiz)
    assert datos.leer("caja", raiz) == antes
    assert "Primera" in _git(raiz, "log", "--oneline").stdout and not (raiz / ".git").exists()
    hay = _git(raiz, "ls-files").stdout.split()
    assert "caja.md" in hay and not any(x.startswith(("datos.db", ".env", "app/node_modules", ".historial")) for x in hay), hay
