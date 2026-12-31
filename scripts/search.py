"""Searches the company's files and the linked projects, staying away from the keys. It is for the programs that cannot search only there on their own.

  python scripts/org.py search "pay button"                    in which files and lines it is, whatever the capitals
  python scripts/org.py search "pay" --in ../my-app/src        only in that folder or file
  python scripts/org.py search "*.md" --names yes              by the name of the file
"""
from __future__ import annotations

import json
import os
import re
from fnmatch import fnmatch
from pathlib import Path

from language import tr

ROOT = Path(__file__).resolve().parent.parent
# The same that every agent is denied in app/lib/server/permissions.ts.
KEYS = (".env", ".env.*", ".npmrc", "*.pem", "*.key", "*.p12", "*.pfx", "*.tfvars", "*.tfstate*", "credentials*", "service-account*", "data.db*", "datos.db*")
SKIP = {".git", ".ssh", ".aws", ".history", ".historial", ".data", ".datos", ".next", "node_modules", "__pycache__", ".venv", "venv", "dist", "build", "backup", "copia"}
MOST = 100


def allowed(root: Path = ROOT) -> list[Path]:
    try:
        linked = json.loads((root / "company/projects.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        linked = []
    return [root.resolve(), *((root / x).resolve() for x in linked if isinstance(x, str))]


def _visible(p: Path) -> bool:
    return not any(fnmatch(p.name.lower(), c) for c in KEYS) and not any(x.lower() in SKIP or x.startswith(".before-") for x in p.parts)


def files(where: Path, homes: list[Path]):
    """The ones that can be read. A link that leads out of these folders is not followed."""
    if where.is_file():
        yield where
        return
    for folder, dirs, names in os.walk(where):
        dirs[:] = sorted(d for d in dirs if d.lower() not in SKIP)
        for n in sorted(names):
            p = Path(folder, n)
            if any(p.resolve().is_relative_to(c) for c in homes):
                yield p


def search(text: str, place: str = "", names: str = "", root: Path = ROOT) -> str:
    root = root.resolve()  # Windows and macOS may give the same folder under another name.
    homes = allowed(root)
    places = [(root / place).resolve()] if place else homes
    for x in places:
        home = next((c for c in homes if x.is_relative_to(c)), None)
        if not home or not x.exists() or not _visible(x.relative_to(home)):
            raise ValueError(tr("search.notThere", place=place))
    try:
        pattern = re.compile(text, re.I)
    except re.error:
        pattern = re.compile(re.escape(text), re.I)
    output: list[str] = []
    for x in places:
        for p in files(x, homes):
            home = next(c for c in homes if p.resolve().is_relative_to(c))
            if not _visible(p.resolve().relative_to(home)):
                continue
            path = os.path.relpath(p, root).replace("\\", "/")
            if names:
                if fnmatch(p.name.lower(), text.lower()):
                    output.append(path)
            elif p.stat().st_size < 1_000_000:
                try:
                    lines = p.read_text(encoding="utf-8").splitlines()
                except (OSError, UnicodeDecodeError):
                    continue
                output += [f"{path}:{i}: {li.strip()[:200]}" for i, li in enumerate(lines, 1) if pattern.search(li)]
            if len(output) >= MOST:
                return "\n".join([*output[:MOST], tr("search.more")])
    return "\n".join(output) or tr("search.nothing")


def test(root: Path) -> None:
    home, app = root / "my company", root / "my-app"
    for d in (home / "company", home / "sales", app / "src", app / "node_modules", root / "neighbor"):
        d.mkdir(parents=True)
    (home / "company/projects.json").write_text('["../my-app"]', encoding="utf-8")
    for p in (home / "sales/a.md", home / ".env", app / "src/pay.ts", app / ".env.local", app / "node_modules/x.js", root / "neighbor/a.md"):
        p.write_text("One\nBotón de PAGAR\n", encoding="utf-8")
    assert search("botón de pagar", root=home).splitlines() == ["sales/a.md:2: Botón de PAGAR", "../my-app/src/pay.ts:2: Botón de PAGAR"], search("botón", root=home)
    assert search("*.ts", names="yes", root=home) == "../my-app/src/pay.ts" and search("(", root=home) == tr("search.nothing")
    for bad in ("../neighbor", "..", "../my-app/.env.local", ".env", "nothing", "../my-app/node_modules"):
        try:
            search("pagar", bad, root=home)
        except ValueError:
            continue
        raise AssertionError(bad)
