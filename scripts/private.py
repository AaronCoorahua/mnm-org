"""Keeps your company out of the code's repository. Looks at what the next commit would save and compares it with your data.

  python scripts/private.py            checks what is in git add
With `git config core.hooksPath .githooks` it runs on its own at each commit, and if it finds something it does not let it through.

It knows your customers, your signature, your keys and whatever you add to company/private.txt, one thing per line. It also stops what .gitignore leaves out, like the videos, even if it was added by force.
It cannot read images: you look at those.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

import data as base
import migrate
from language import tr

ROOT = Path(__file__).resolve().parent.parent
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]*\w")
NO_DATA = {"no data", "sin dato"}


def finder(text: str) -> re.Pattern:
    """A phone or an identity number is found even if written with other spaces; the rest, as a whole word."""
    digits = re.sub(r"\D", "", text)
    if len(digits) >= 7 and not re.search(r"[^\W\d_]", text):
        return re.compile(r"(?<!\d)(?:\+?\d{1,3}[\s.-]*)?" + r"[\s.()-]*".join(digits[-9:] if text.strip().startswith("+") else digits) + r"(?!\d)")
    return re.compile(r"(?<!\w)" + r"\s+".join(map(re.escape, text.split())) + r"(?!\w)", re.I)


def private_things(root: Path = ROOT) -> dict[str, re.Pattern]:
    """What cannot get out, with the name of what it is. With the made-up company there is nothing to protect among the customers."""
    r: dict[str, str] = {}
    read = lambda n: (root / n).read_text(encoding="utf-8-sig") if (root / n).exists() else ""  # noqa: E731
    if (root / "data.db").exists() and not (root / ".example").exists():
        for c in base.read("customers", root):
            r |= {c["company"]: "customer", c["tax_id"] or "": "customerId"}
            if " " in (c["contact"] or ""):
                r[c["contact"]] = "contactName"
            r |= dict.fromkeys(EMAIL.findall(" ".join(str(v) for v in c.values())), "contactEmail")
            if re.fullmatch(r"[\d\s+().-]{7,}", c["contact_info"] or ""):
                r[c["contact_info"]] = "contactPhone"
    signature = json.loads(read("company/sender.json") or "{}")
    r |= {signature.get("phone", ""): "yourPhone", signature.get("linkedin", ""): "yourLinkedin"}
    r |= {v.strip().strip("\"'"): "key" for _, _, v in (x.partition("=") for x in read(".env").splitlines() if not x.startswith("#"))}
    r |= {x.strip(): "listed" for x in read("company/private.txt").splitlines()}
    return {f"{tr(f'private.{what}')}\0{t}": finder(t) for t, what in r.items() if len(t.strip()) >= 5 and t.lower() not in NO_DATA}


def findings(lines: list[tuple[str, str]], look_for: dict[str, re.Pattern]) -> list[str]:
    """Where something private shows up. It does not repeat it: this may end up written in a conversation."""
    return sorted({f"{where}: {what.split(chr(0))[0]}" for where, text in lines for what, p in look_for.items() if p.search(text)})


def added(diff: str) -> list[tuple[str, str]]:
    """From a diff, each new line with its file."""
    r, file, inside = [], "", False
    for x in diff.splitlines():
        if x.startswith("diff --git "):
            inside = False
        elif x.startswith("@@"):
            inside = True
        elif not inside and x.startswith("+++ "):
            file = x[4:].strip().strip('"').removeprefix("b/")
        elif inside and x.startswith("+"):
            r.append((file, x[1:]))
    return r


def git(*command: str, stdin: str | None = None) -> str:
    p = subprocess.run(["git", "-c", "core.quotepath=off", *command], cwd=ROOT, capture_output=True, encoding="utf-8", errors="replace", input=stdin)
    if p.returncode not in ((0, 1) if command[0] == "check-ignore" else (0,)):
        raise SystemExit(tr("private.failed", why=p.stderr.strip()))
    return p.stdout


def check(message: str = "") -> int:
    # With -z, separated by a zero: that way a name with spaces or accents, or the line break of Windows, does not hide a file.
    fresh = [x for x in git("diff", "--cached", "--name-only", "--no-renames", "--diff-filter=d", "-z").split("\0") if x]
    bad = [tr("private.notPublished", path=x) for x in git("check-ignore", "--no-index", "--stdin", "-z", stdin="\0".join(fresh)).split("\0") if x]
    lines = added(git("diff", "--cached", "-U0", "--no-color", "--no-ext-diff", "--src-prefix=a/", "--dst-prefix=b/"))
    bad += findings([*lines, *((x, x) for x in fresh), (tr("private.message"), message)], private_things())
    for x in fresh:
        if x.lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".gif", ".pdf")):
            print(tr("private.lookYourself", path=x))
    if bad:
        print(tr("private.blocked") + "\n" + "\n".join(f"- {x}" for x in bad))
    return 1 if bad else 0


def test(root: Path) -> None:
    """With its own test company, so as not to dirty the one of the other tests."""
    root = root / "other"
    (root / "company").mkdir(parents=True)
    (root / "company/sender.json").write_text(json.dumps({"name": "Ana", "phone": "+51 987 654 321", "linkedin": "https://www.linkedin.com/in/ana-prueba"}), encoding="utf-8")
    (root / "company/private.txt").write_text("Proyecto Colibrí\n", encoding="utf-8")
    (root / ".env").write_text("# note\nGROQ_KEY=gsk_prueba123\nEMPTY=\n", encoding="utf-8")
    base.add("customers", {"company": "Ferretería Loma", "tax_id": "20111222333", "contact": "Rosa Quispe", "contact_info": "rosa@loma.pe"}, root)
    b = private_things(root)
    sees = lambda t: findings([("a.md", t)], b)  # noqa: E731
    for t in ("Hi, ferretería  loma", "RUC 20111222333.", "Rosa Quispe said", "to rosa@loma.pe", "call 987654321", "at +51 987-654-321", "linkedin.com https://www.linkedin.com/in/ana-prueba", "k = 'gsk_prueba123'", "the proyecto colibrí"):
        assert sees(t), t
    assert not any("gsk_prueba123" in x for x in sees("gsk_prueba123"))  # it warns without repeating the key
    for t in ("Any ferretería", "Rosa", "no data", "9876543210", ""):
        assert not sees(t), t
    diff = "diff --git a/x.md b/x.md\n--- a/x.md\n+++ b/x.md\n@@ -1 +1,2 @@\n-Ferretería Loma\n+++ new\n+hi\n"
    assert added(diff) == [("x.md", "++ new"), ("x.md", "hi")]


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    migrate.run_if_needed()  # with the old names it would not recognize your customers
    file = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    sys.exit(check(file.read_text(encoding="utf-8") if file else ""))
