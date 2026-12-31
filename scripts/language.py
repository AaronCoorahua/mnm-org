"""The language of the scripts: the same one the app uses, chosen in the app and kept in company/company.json.

Every text a person reads is in app/locales/<language>/cli.json, and what makes a draft sound fake, in style.json. To add a language, copy a folder of app/locales, translate it and add its line in app/lib/i18n.ts.
"""
from __future__ import annotations

import json
import re
from functools import cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOCALES = ROOT / "app/locales"
DEFAULT = "en"


@cache
def _read(lang: str, name: str) -> dict:
    return json.loads((LOCALES / lang / f"{name}.json").read_text(encoding="utf-8"))


def languages() -> list[str]:
    return sorted(p.name for p in LOCALES.iterdir() if (p / "cli.json").exists())


def chosen(root: Path = ROOT) -> str | None:
    """The one the person picked, or nothing until they do."""
    try:
        lang = json.loads((root / "company/company.json").read_text(encoding="utf-8")).get("language")
    except (OSError, ValueError, AttributeError):
        return None
    return lang if lang in languages() else None


def _find(lang: str, key: str) -> str:
    x = _read(lang, "cli")
    for part in key.split("."):
        x = x[part]
    return x


def tr(key: str, root: Path = ROOT, **values: object) -> str:
    """The text of a key in the chosen language, with its {values} in place."""
    return re.sub(r"\{(\w+)\}", lambda m: str(values[m[1]]) if m[1] in values else m[0], _find(chosen(root) or DEFAULT, key))


def in_all(key: str) -> list[str]:
    """The same text in every language: to recognize something written before the language was changed."""
    return [_find(x, key) for x in languages()]


def style(root: Path = ROOT) -> dict:
    return _read(chosen(root) or DEFAULT, "style")


def templates(which: str, lang: str | None = None, root: Path = ROOT) -> Path:
    """The files a new company starts with (`empty`) or the made-up company (`example`)."""
    return LOCALES / (lang or chosen(root) or DEFAULT) / "templates" / which
