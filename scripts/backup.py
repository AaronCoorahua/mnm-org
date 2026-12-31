"""The company's history: a separate git, in .history, only on this computer. It keeps the texts, the code and the database as text.

It is apart from .git on purpose: your customers and your cash never enter the code's repository, so pushing it to GitHub does not publish them.

  python scripts/org.py save "What changed"      the app does it on its own after each job and each change of yours
  python scripts/org.py rebuild                  makes data.db again from backup/data.sql; the one that was there stays next to it, with the date
"""
from __future__ import annotations

import sqlite3
import subprocess
from datetime import datetime
from pathlib import Path

import data
from language import tr

# What must not stay in the history goes here. .gitignore is no use for this: it holds exactly what is kept here.
OUT = [".env", ".env.*", ".history", ".before-*", "app/node_modules", "app/.next", "app/.data", "app/*.tsbuildinfo", "**/__pycache__", "data.db*", "exported", "videos/**/*.mp4", "videos/**/frames", "videos/**/sheet.png"]


def _git(root: Path, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", f"--git-dir={root / '.history'}", f"--work-tree={root}", "-c", "user.name=MNM Org", "-c", "user.email=org@local", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=", "-c", "core.autocrlf=false", *args],
                          cwd=root, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60)


def save(message: str, root: Path = data.ROOT) -> bool:
    """Leaves a version of everything. Returns False if there was nothing new."""
    if not (root / ".history").exists():
        _git(root, "init", "-q", "-b", "history")
    (root / "backup").mkdir(exist_ok=True)
    with data.connect(root) as c:
        text = "\n".join(c.iterdump()) + "\n"
    (root / "backup/data.sql").write_text(text, encoding="utf-8", newline="\n")
    r = _git(root, "add", "-A", "-f", "--", ".", *(f":(exclude,glob){x}" for x in OUT))
    if r.returncode == 0:
        if _git(root, "diff", "--cached", "--quiet").returncode == 0:
            return False
        r = _git(root, "commit", "-q", "-m", " ".join(message.split())[:200] or "Changes")
    if r.returncode:
        raise ValueError(tr("backup.failed", why=r.stderr.strip()[-300:]))
    return True


def rebuild(root: Path = data.ROOT) -> None:
    text = (root / "backup/data.sql").read_text(encoding="utf-8")
    fresh, current = root / "data.new.db", root / "data.db"
    fresh.unlink(missing_ok=True)
    c = sqlite3.connect(fresh)
    c.executescript(text)
    c.close()
    if current.exists():
        current.rename(root / f"data.db.{datetime.now():%Y%m%d-%H%M%S}")
    fresh.rename(current)


def test(root: Path) -> None:
    before = data.read("cash", root)
    (root / ".env").write_text("KEY=test", encoding="utf-8")
    (root / ".gitignore").write_text("cash.md\nmodules/\n", encoding="utf-8")  # the code's one ignores the data; the history does not
    (root / "cash.md").write_text("x", encoding="utf-8")
    (root / "app/node_modules/a").mkdir(parents=True)
    (root / "app/node_modules/a/b.js").write_text("x", encoding="utf-8")
    assert save("First", root) and not save("Nothing new", root)
    with data.connect(root, write=True) as c:
        c.execute("DELETE FROM cash")
    assert not data.read("cash", root)
    rebuild(root)
    assert data.read("cash", root) == before
    assert "First" in _git(root, "log", "--oneline").stdout and not (root / ".git").exists()
    kept = _git(root, "ls-files").stdout.split()
    assert "cash.md" in kept and not any(x.startswith(("data.db", ".env", "app/node_modules", ".history")) for x in kept), kept
