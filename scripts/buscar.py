"""Buscar en los archivos de la empresa y en los proyectos enlazados, sin pasar por las claves. Es para los programas que no saben buscar solo ahí.

  python scripts/org.py buscar "botón de pagar"                en qué archivos y líneas está, sin importar las mayúsculas
  python scripts/org.py buscar "pagar" --en ../mi-app/src      solo en esa carpeta o archivo
  python scripts/org.py buscar "*.md" --nombres si             por el nombre del archivo
"""
from __future__ import annotations

import json
import os
import re
from fnmatch import fnmatch
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
# Lo mismo que se le niega a cualquier agente en app/lib/servidor/permisos.ts.
CLAVES = (".env", ".env.*", ".npmrc", "*.pem", "*.key", "*.p12", "*.pfx", "*.tfvars", "*.tfstate*", "credentials*", "service-account*", "datos.db*")
SALTA = {".git", ".ssh", ".aws", ".historial", ".datos", ".next", "node_modules", "__pycache__", ".venv", "venv", "dist", "build", "copia"}
MAXIMO = 100


def permitidas(raiz: Path = RAIZ) -> list[Path]:
    try:
        enlazados = json.loads((raiz / "empresa/proyectos.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        enlazados = []
    return [raiz.resolve(), *((raiz / x).resolve() for x in enlazados if isinstance(x, str))]


def _se_ve(p: Path) -> bool:
    return not any(fnmatch(p.name.lower(), c) for c in CLAVES) and not SALTA & {x.lower() for x in p.parts}


def archivos(donde: Path, casas: list[Path]):
    """Los que se pueden leer. Un enlace que lleva fuera de estas carpetas no se sigue."""
    if donde.is_file():
        yield donde
        return
    for carpeta, dirs, nombres in os.walk(donde):
        dirs[:] = sorted(d for d in dirs if d.lower() not in SALTA)
        for n in sorted(nombres):
            p = Path(carpeta, n)
            if any(p.resolve().is_relative_to(c) for c in casas):
                yield p


def buscar(texto: str, en: str = "", nombres: str = "", raiz: Path = RAIZ) -> str:
    raiz = raiz.resolve()  # Windows y macOS pueden dar la misma carpeta con otro nombre.
    casas = permitidas(raiz)
    lugares = [(raiz / en).resolve()] if en else casas
    for x in lugares:
        casa = next((c for c in casas if x.is_relative_to(c)), None)
        if not casa or not x.exists() or not _se_ve(x.relative_to(casa)):
            raise ValueError(f"Ahí no puedo buscar: {en}. Solo en esta carpeta y en los proyectos enlazados.")
    try:
        patron = re.compile(texto, re.I)
    except re.error:
        patron = re.compile(re.escape(texto), re.I)
    salida: list[str] = []
    for x in lugares:
        for p in archivos(x, casas):
            casa = next(c for c in casas if p.resolve().is_relative_to(c))
            if not _se_ve(p.resolve().relative_to(casa)):
                continue
            ruta = os.path.relpath(p, raiz).replace("\\", "/")
            if nombres:
                if fnmatch(p.name.lower(), texto.lower()):
                    salida.append(ruta)
            elif p.stat().st_size < 1_000_000:
                try:
                    lineas = p.read_text(encoding="utf-8").splitlines()
                except (OSError, UnicodeDecodeError):
                    continue
                salida += [f"{ruta}:{i}: {li.strip()[:200]}" for i, li in enumerate(lineas, 1) if patron.search(li)]
            if len(salida) >= MAXIMO:
                return "\n".join([*salida[:MAXIMO], "Hay más. Busca algo más preciso o en una carpeta, con --en."])
    return "\n".join(salida) or "No encontré nada."


def probar(raiz: Path) -> None:
    casa, app = raiz / "mi empresa", raiz / "mi-app"
    for d in (casa / "empresa", casa / "ventas", app / "src", app / "node_modules", raiz / "vecino"):
        d.mkdir(parents=True)
    (casa / "empresa/proyectos.json").write_text('["../mi-app"]', encoding="utf-8")
    for p in (casa / "ventas/a.md", casa / ".env", app / "src/pago.ts", app / ".env.local", app / "node_modules/x.js", raiz / "vecino/a.md"):
        p.write_text("Uno\nBotón de PAGAR\n", encoding="utf-8")
    assert buscar("botón de pagar", raiz=casa).splitlines() == ["ventas/a.md:2: Botón de PAGAR", "../mi-app/src/pago.ts:2: Botón de PAGAR"], buscar("botón", raiz=casa)
    assert buscar("*.ts", nombres="si", raiz=casa) == "../mi-app/src/pago.ts" and buscar("(", raiz=casa) == "No encontré nada."
    for mala in ("../vecino", "..", "../mi-app/.env.local", ".env", "nada", "../mi-app/node_modules"):
        try:
            buscar("pagar", mala, raiz=casa)
        except ValueError:
            continue
        raise AssertionError(mala)
