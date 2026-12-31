"""Que nada de tu empresa entre al repositorio del código. Mira lo que se va a guardar en el próximo commit y lo compara con tus datos.

  python scripts/privado.py            revisa lo que está en git add
Con `git config core.hooksPath .githooks` se corre solo en cada commit, y si encuentra algo no lo deja pasar.

Conoce tus clientes, tu firma, tus claves y lo que agregues en empresa/privado.txt, una cosa por línea. Tampoco deja pasar lo que .gitignore deja fuera, como los videos, aunque se agregue a la fuerza.
No sabe leer imágenes: esas las miras tú.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

import datos as base

RAIZ = Path(__file__).resolve().parent.parent
CORREO = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]*\w")


def buscador(texto: str) -> re.Pattern:
    """Un teléfono o un número de identidad se encuentra aunque esté escrito con otros espacios; lo demás, como palabra entera."""
    cifras = re.sub(r"\D", "", texto)
    if len(cifras) >= 7 and not re.search(r"[^\W\d_]", texto):
        return re.compile(r"(?<!\d)(?:\+?\d{1,3}[\s.-]*)?" + r"[\s.()-]*".join(cifras[-9:] if texto.strip().startswith("+") else cifras) + r"(?!\d)")
    return re.compile(r"(?<!\w)" + r"\s+".join(map(re.escape, texto.split())) + r"(?!\w)", re.I)


def privados(raiz: Path = RAIZ) -> dict[str, re.Pattern]:
    """Lo que no puede salir, con el nombre de qué es. Con la empresa inventada no hay nada que cuidar en los clientes."""
    r: dict[str, str] = {}
    leer = lambda n: (raiz / n).read_text(encoding="utf-8-sig") if (raiz / n).exists() else ""  # noqa: E731
    if (raiz / "datos.db").exists() and not (raiz / ".ejemplo").exists():
        for c in base.leer("clientes", raiz):
            r |= {c["empresa"]: "un cliente", c["id_fiscal"] or "": "el número de un cliente"}
            if " " in (c["contacto"] or ""):
                r[c["contacto"]] = "el nombre de un contacto"
            r |= dict.fromkeys(CORREO.findall(" ".join(str(v) for v in c.values())), "el correo de un contacto")
            if re.fullmatch(r"[\d\s+().-]{7,}", c["medio"] or ""):
                r[c["medio"]] = "el teléfono de un contacto"
    firma = json.loads(leer("empresa/remitente.json") or "{}")
    r |= {firma.get("telefono", ""): "tu teléfono", firma.get("linkedin", ""): "tu LinkedIn"}
    r |= {v.strip().strip("\"'"): "una clave de .env" for _, _, v in (x.partition("=") for x in leer(".env").splitlines() if not x.startswith("#"))}
    r |= {x.strip(): "algo de empresa/privado.txt" for x in leer("empresa/privado.txt").splitlines()}
    return {que: buscador(t) for t, que in r.items() if len(t.strip()) >= 5 and t != "sin dato" for que in [f"{que}\0{t}"]}


def hallazgos(lineas: list[tuple[str, str]], buscar: dict[str, re.Pattern]) -> list[str]:
    """Dónde aparece algo privado. No repite el dato: esto puede quedar escrito en una conversación."""
    return sorted({f"{donde}: {que.split(chr(0))[0]}" for donde, texto in lineas for que, p in buscar.items() if p.search(texto)})


def agregadas(diff: str) -> list[tuple[str, str]]:
    """De un diff, cada línea nueva con su archivo."""
    r, archivo, dentro = [], "", False
    for x in diff.splitlines():
        if x.startswith("diff --git "):
            dentro = False
        elif x.startswith("@@"):
            dentro = True
        elif not dentro and x.startswith("+++ "):
            archivo = x[4:].strip().strip('"').removeprefix("b/")
        elif dentro and x.startswith("+"):
            r.append((archivo, x[1:]))
    return r


def git(*orden: str, entrada: str | None = None) -> str:
    p = subprocess.run(["git", "-c", "core.quotepath=off", *orden], cwd=RAIZ, capture_output=True, encoding="utf-8", errors="replace", input=entrada)
    if p.returncode not in ((0, 1) if orden[0] == "check-ignore" else (0,)):
        raise SystemExit(f"No pude revisar el commit: {p.stderr.strip()}")
    return p.stdout


def revisar(mensaje: str = "") -> int:
    # Con -z, separados por un cero: así un nombre con espacios o tildes, o el salto de línea de Windows, no esconde un archivo.
    nuevos = [x for x in git("diff", "--cached", "--name-only", "--no-renames", "--diff-filter=d", "-z").split("\0") if x]
    mal = [f"{x}: es de tu empresa, un video o algo que no se publica" for x in git("check-ignore", "--no-index", "--stdin", "-z", entrada="\0".join(nuevos)).split("\0") if x]
    lineas = agregadas(git("diff", "--cached", "-U0", "--no-color", "--no-ext-diff", "--src-prefix=a/", "--dst-prefix=b/"))
    mal += hallazgos([*lineas, *((x, x) for x in nuevos), ("El mensaje del commit", mensaje)], privados())
    for x in nuevos:
        if x.lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".gif", ".pdf")):
            print(f"Mira tú {x}: no sé leer imágenes.")
    if mal:
        print("Esto no puede ir al repositorio público:\n" + "\n".join(f"- {x}" for x in mal))
    return 1 if mal else 0


def probar(raiz: Path) -> None:
    """Con su propia empresa de prueba, para no ensuciar la de las otras pruebas."""
    raiz = raiz / "otra"
    (raiz / "empresa").mkdir(parents=True)
    (raiz / "empresa/remitente.json").write_text(json.dumps({"nombre": "Ana", "telefono": "+51 987 654 321", "linkedin": "https://www.linkedin.com/in/ana-prueba"}), encoding="utf-8")
    (raiz / "empresa/privado.txt").write_text("Proyecto Colibrí\n", encoding="utf-8")
    (raiz / ".env").write_text("# nota\nGROQ_KEY=gsk_prueba123\nVACIA=\n", encoding="utf-8")
    base.nueva("clientes", {"empresa": "Ferretería Loma", "id_fiscal": "20111222333", "contacto": "Rosa Quispe", "medio": "rosa@loma.pe"}, raiz)
    b = privados(raiz)
    ve = lambda t: hallazgos([("a.md", t)], b)  # noqa: E731
    for t in ("Hola, ferretería  loma", "RUC 20111222333.", "Rosa Quispe dijo", "a rosa@loma.pe", "llama al 987654321", "al +51 987-654-321", "linkedin.com https://www.linkedin.com/in/ana-prueba", "k = 'gsk_prueba123'", "el proyecto colibrí"):
        assert ve(t), t
    assert not any("gsk_prueba123" in x for x in ve("gsk_prueba123"))  # avisa sin repetir la clave
    for t in ("Una ferretería cualquiera", "Rosa", "sin dato", "9876543210", ""):
        assert not ve(t), t
    diff = "diff --git a/x.md b/x.md\n--- a/x.md\n+++ b/x.md\n@@ -1 +1,2 @@\n-Ferretería Loma\n+++ nuevo\n+hola\n"
    assert agregadas(diff) == [("x.md", "++ nuevo"), ("x.md", "hola")]


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    archivo = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    sys.exit(revisar(archivo.read_text(encoding="utf-8") if archivo else ""))
