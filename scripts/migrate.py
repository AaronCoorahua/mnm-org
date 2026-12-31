"""Brings an installation from before 0.3.0, when everything was in Spanish, to the names of today: folders, database, settings and drafts.

It runs on its own the first time something of the new version is used. It works on a copy: the originals stay whole in .before-0.3.0/, and if anything fails everything is left as it was. The old names are in app/lib/legacy.json.
"""
from __future__ import annotations

import csv
import io
import json
import os
import re
import shutil
import sqlite3
import sys
import time
from contextlib import closing
from datetime import date
from functools import cache
from pathlib import Path

import data as base
from language import tr

ROOT = Path(__file__).resolve().parent.parent
BEFORE, STAGE, LOCK = ".before-0.3.0", ".before-stage", ".before-lock"
TEXTS = (".md", ".txt", ".json", ".html", ".csv")
# How the briefs of the tasks that are created on their own used to start. They had no other mark.
OLD_HANDOFFS = {"talking": "/reunion {}, antes", "demo": "/correo {}, ya vio la demo", "trial": "{} va a empezar a probar.", "customer": "{} ya es cliente."}
OLD_REMINDERS = {"Experimento": "experiments", "Pago": "bills"}


@cache
def names() -> dict:
    return json.loads((ROOT / "app/lib/legacy.json").read_text(encoding="utf-8"))


def new_path(path: str) -> str:
    """`ventas/fichas/ana.md` becomes `sales/profiles/ana.md`. Names the person or an agent chose stay."""
    n, parts = names(), path.split("/")
    if parts[0] not in n["folders"]:
        return path
    first, inside = n["folders"][parts[0]], parts[1:]
    if first == "product" and inside[:1] == ["fichas"]:
        inside[0] = "specs"
    inside = [n["parts"].get(x, x) for x in inside[:-1]] + [n["files"].get(x, n["parts"].get(x, x)) for x in inside[-1:]]
    if inside and (first == "weeks" or (first == "company" and inside[0] == "agents")):  # one file per area
        stem, dot, end = inside[-1].partition(".")
        inside[-1] = n["people"].get(stem, stem) + dot + end
    return "/".join([first, *inside])


def new_text(text: str, root: Path) -> str:
    """The paths, the /commands and the calls to org.py inside a text. A path is only changed if it is one: “ventas/marketing” in a sentence is not."""
    n = names()

    def a_path(m: re.Match) -> str:
        path = m[0].rstrip(".")
        real = path.rstrip("/")
        known = "/" in real and (new_path(real) != real) and (re.search(r"\.(md|json|csv|txt|html|png|jpg|mp4|wav|sql)$", real) or (root / real).exists() or real.split("/")[1] in n["parts"])
        alone = path.endswith("/") and real in n["folders"] and m.string[m.end():m.end() + 1] in ("`", "")
        return (new_path(real) + path[len(real):] + m[0][len(path):]) if known or alone else m[0]

    def a_call(m: re.Match) -> str:
        order, table, rest = m[2], m[3] or "", m[4]
        t = n["tables"].get(table.strip())
        columns, values = (t["columns"], t.get("values", {})) if t else ({}, {})

        def option(o: re.Match) -> str:
            value = values.get(o[1], {}).get(o[3] or "", o[3] or "")
            return f"--{columns.get(o[1]) or n['cliOptions'].get(o[1], o[1])}{o[2]}{value}"
        return m[1] + n["cli"].get(order, order) + (table.replace(table.strip(), t["name"]) if t else table) + re.sub(r"--(\w+)([ =]?)([\w]*)", option, rest)

    text = re.sub(r"(org\.py\"? )(\w+)( \w+)?([^`\n]*)", a_call, text)
    text = re.sub(rf"(?<![\w/.-])(?:{'|'.join(n['folders'])})/[\w./{{}}-]*", a_path, text)
    text = re.sub(rf"(?<![\w/.:])/({'|'.join(map(re.escape, n['commands']))})(?![\w/.-])", lambda m: "/" + n["commands"][m[1]], text)
    return re.sub(r"(/(?:content|video)) pieza (?=\d)", r"\1 piece ", text)  # How the task of a piece says which one it is.


def new_keys(x: object, keys: dict) -> object:
    if isinstance(x, dict):
        return {keys.get(k, k): new_keys(v, keys) for k, v in x.items()}
    return [new_keys(v, keys) for v in x] if isinstance(x, list) else x


def new_row(table: str, row: dict) -> dict:
    """A row with its new columns and values. What has no equivalent gets the usual value; a person who no longer exists, the owner."""
    t = names()["tables"][table]
    columns, values, kinds = t["columns"], t.get("values", {}), base.TABLES[t["name"]]
    r = {"id": row["id"]} if "id" in row else {}
    for old, new in columns.items():
        if old not in row:
            continue
        v, kind = row[old], kinds[new]
        if isinstance(kind, list):
            v = values.get(old, {}).get(v, v)
            v = v if v in kind else "owner" if "owner" in kind else kind[0]
        r[new] = v
    if t["name"] == "activity" and r.get("type") == "stage":
        r["what"] = " > ".join(names()["tables"]["clientes"]["values"]["etapa"].get(x, x) for x in r["what"].split(" > "))
    return r


def _about(task: dict, customers: list[dict]) -> str:
    """What a task that was created on its own is about."""
    if m := re.match(r"(Experimento|Pago) (\d+): ", task["pedido"]):
        return f"{OLD_REMINDERS[m[1]]}:{m[2]}"
    for c in customers:
        for stage, start in OLD_HANDOFFS.items():
            if task["pedido"].startswith(start.format(c["empresa"])):
                return f"customers:{c['id']}:{stage}"
    return ""


def _database(old: Path, stage: Path, root: Path) -> None:
    with closing(sqlite3.connect(f"{old.as_uri()}?mode=ro", uri=True, timeout=15)) as c:
        c.row_factory = sqlite3.Row
        there = {x[0] for x in c.execute("SELECT name FROM sqlite_master WHERE type = 'table'")}
        rows = {t: [dict(x) for x in c.execute(f"SELECT * FROM {t} ORDER BY id")] for t in names()["tables"] if t in there}
        last = dict(c.execute("SELECT name, seq FROM sqlite_sequence")) if "sqlite_sequence" in there else {}
    with base.connect(stage, write=True) as c:
        for table, xs in rows.items():
            name = names()["tables"][table]["name"]
            for x in xs:
                r = new_row(table, x)
                if name == "tasks":
                    r["about"] = _about(x, rows.get("clientes", []))
                r = {k: new_text(v, root) if isinstance(v, str) and k in ("brief", "note", "spec", "lesson", "file", "contact_info", "result") else v for k, v in r.items()}
                c.execute(f"INSERT INTO {name} ({', '.join(r)}) VALUES ({', '.join('?' * len(r))})", list(r.values()))
            if last.get(table):  # a number already used is not repeated, even if its row was deleted
                c.execute("DELETE FROM sqlite_sequence WHERE name = ?", [name])
                c.execute("INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)", [name, last[table]])
    with base.connect(stage) as c:
        for table, xs in rows.items():
            if c.execute(f"SELECT count(*) FROM {names()['tables'][table]['name']}").fetchone()[0] != len(xs):
                raise ValueError(f"{table}: {len(xs)}")


def _draft(text: str) -> str:
    """The header of a draft: its fields and its type."""
    m = re.match(r"(---\r?\n)(.*?)(\r?\n---\r?\n?)(.*)", text, re.S)
    if not m:
        return text
    n, out = names(), []
    for line in m[2].split("\n"):
        k, colon, v = line.partition(":")
        k = n["draftHeader"].get(k.strip(), k)
        out.append(k + colon + (v.replace(v.strip(), n["draftType"].get(v.strip(), v.strip())) if k == "type" and v.strip() else v))
    return m[1] + "\n".join(out) + m[3] + m[4]


def _file(old: Path, path: str, target: Path, root: Path) -> None:
    """One file of the company, with its new name inside the copy."""
    target.parent.mkdir(parents=True, exist_ok=True)
    if old.suffix == ".antes":  # how a customer was before a draft was marked as sent
        row = json.loads(old.read_text(encoding="utf-8"))
        target.with_suffix(".before").write_text(json.dumps({**new_row("clientes", row), "activity": row.get("actividad", [])}, ensure_ascii=False), encoding="utf-8")
        return
    if old.suffix.lower() not in TEXTS:
        shutil.copy2(old, target)
        return
    try:
        text = old.read_bytes().decode("utf-8-sig")
    except UnicodeDecodeError:  # not one of ours: as it came
        shutil.copy2(old, target)
        return
    keys = names()["jsonKeys"].get(target.name) if path.startswith("company/") else None
    if keys:
        try:
            text = json.dumps(new_keys(json.loads(text), keys), ensure_ascii=False, indent=2) + "\n"
        except ValueError:
            pass  # it was already broken: it goes as it is
    elif target.suffix != ".json":
        text = new_text(_draft(text) if path.startswith("drafts/") else text, root)
    target.write_bytes(text.encode("utf-8"))
    shutil.copystat(old, target)  # the date of a draft is shown


def _company(root: Path, stage: Path) -> None:
    for folder, name in names()["folders"].items():
        if folder in ("videos", "copia") or not (root / folder).is_dir():
            continue
        (stage / name).mkdir(exist_ok=True)
        for p in sorted((root / folder).rglob("*")):
            path = new_path(p.relative_to(root).as_posix())
            if p.is_dir():
                (stage / path).mkdir(parents=True, exist_ok=True)
            else:
                _file(p, path, stage / path, root)
    settings = stage / "company/company.json"
    settings.parent.mkdir(exist_ok=True)
    mine = json.loads(settings.read_text(encoding="utf-8")) if settings.exists() else {}
    settings.write_text(json.dumps({**mine, "language": "es"}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    if (root / ".ejemplo").exists():
        brought = json.loads((root / ".ejemplo").read_text(encoding="utf-8"))
        (stage / ".example").write_text(json.dumps({"files": [new_path(x) for x in brought["archivos"]], "rows": {names()["tables"][t]["name"]: ids for t, ids in brought["filas"].items() if t in names()["tables"]}}, ensure_ascii=False), encoding="utf-8")
    if (root / "CLAUDE.local.md").exists():
        (stage / "CLAUDE.local.md").write_text(new_text((root / "CLAUDE.local.md").read_text(encoding="utf-8"), root), encoding="utf-8", newline="\n")


def _app(root: Path, stage: Path) -> None:
    """What the app keeps of each job. The logs are copied as they are: they are what was said that day."""
    old, new = root / "app/.datos", stage / "app/.data"
    if not old.is_dir():
        return
    new.mkdir(parents=True)
    n = names()
    ends = {".salida": ".out", ".pedido": ".request", ".equipo": ".team"}
    for p in sorted(old.iterdir()):
        if p.name == "registros":
            shutil.copytree(p, new / "logs")
        elif p.is_dir() or p.name == "uso.json":  # the usage is worked out again
            continue
        elif p.suffix == ".json":
            name = {"recados.json": "messages.json", "rutinas.json": "routines.json"}.get(p.name, p.name)
            try:
                x = new_keys(json.loads(p.read_text(encoding="utf-8")), n["jsonKeys"].get(name, n["jsonKeys"]["job"]))
            except ValueError:
                continue
            if name == p.name and isinstance(x, dict):
                x |= {k: new_text(x[k], root) for k in ("text", "first") if x.get(k)}
                if x.get("agent"):
                    x["agent"] = n["people"].get(x["agent"], x["agent"])
            (new / name).write_text(json.dumps(x, ensure_ascii=False), encoding="utf-8")
        else:
            shutil.copy2(p, new / (p.stem + ends.get(p.suffix, p.suffix)))


def _videos(root: Path) -> None:
    """The videos weigh a lot, so they are not copied: only what the script looks for by name is renamed. All of it can be made again."""
    n = names()
    for p in sorted((root / "videos").glob("*/*")):
        if p.parent.name == "base" and p.name != "musica.wav":
            continue
        new = p.with_name(n["parts"].get(p.name, n["files"].get(p.name, p.name)))
        try:
            if new != p and not new.exists():
                p.rename(new)
            if new.name == "script.csv":
                head, line, rest = new.read_text(encoding="utf-8-sig").partition("\n")
                fields = {"texto": "text", "inicio": "start", "fin": "end"}
                new.write_text(",".join(fields.get(x.strip(), x.strip()) for x in head.split(",")) + line + rest, encoding="utf-8", newline="\n")
            if new.suffix == ".html":
                new.write_text(new.read_text(encoding="utf-8").replace("base/letras/", "base/fonts/").replace("fraunces-italica", "fraunces-italic"), encoding="utf-8", newline="\n")
        except OSError as e:
            print(f"{p.name}: {e}", file=sys.stderr)


def _startup(root: Path) -> None:
    """If the app opens with Windows, its shortcut called the old name."""
    p = Path(os.environ.get("APPDATA", "")) / "Microsoft/Windows/Start Menu/Programs/Startup/MNM Org.cmd"
    try:
        if os.name == "nt" and str(root / "abrir.cmd") in (t := p.read_text(encoding="utf-8")):
            p.write_text(t.replace("abrir.cmd", "start.cmd"), encoding="utf-8")
    except OSError:
        pass  # it does not open with Windows


def migrate(root: Path) -> Path:
    """Returns where the originals ended up."""
    stage, before, moved = root / STAGE, root / BEFORE, []
    shutil.rmtree(stage, ignore_errors=True)
    stage.mkdir()
    try:
        if (root / "datos.db").exists():
            _database(root / "datos.db", stage, root)
        _company(root, stage)
        _app(root, stage)
        while before.exists():  # an earlier copy is never overwritten
            before = before.with_name(before.name + "b")
        before.mkdir()

        def swap(source: Path, target: Path) -> None:
            target.parent.mkdir(parents=True, exist_ok=True)
            source.rename(target)
            moved.append((source, target))
        olds = [x for x in names()["folders"] if x != "videos"] + ["datos.db", "datos.db-journal", ".ejemplo", "CLAUDE.local.md", "app/.datos", "exportado"]
        for x in olds:
            if (root / x).exists():
                swap(root / x, before / x)
        for p in [*stage.iterdir(), *(stage / "app").glob(".data")]:
            path = p.relative_to(stage)
            if path.as_posix() == "app":
                continue
            if (root / path).exists():  # something new was already there: it is kept too
                swap(root / path, before / "new" / path)
            swap(p, root / path)
        if (root / ".historial").exists() and not (root / ".history").exists():
            swap(root / ".historial", root / ".history")
    except BaseException:
        for source, target in reversed(moved):
            target.rename(source)
        shutil.rmtree(stage, ignore_errors=True)
        if before.exists() and not any(x.is_file() for x in before.rglob("*")):
            shutil.rmtree(before, ignore_errors=True)
        raise
    shutil.rmtree(stage, ignore_errors=True)
    _videos(root)
    _startup(root)
    return before


def needed(root: Path) -> bool:
    return (root / "datos.db").exists() or (root / "empresa/negocio.md").exists() or (root / "empresa/empresa.json").exists()


def run_if_needed(root: Path = ROOT) -> None:
    """Several processes may ask at once: one does it and the rest wait."""
    lock = root / LOCK
    if not needed(root) and not lock.exists():
        return
    if not lock.exists() and (root / "datos.db").exists() and (root / "data.db").exists():
        raise ValueError(tr("migrate.both", root))
    try:
        if time.time() - lock.stat().st_mtime > 600:  # whoever had it was cut off
            lock.unlink()
    except OSError:
        pass
    try:
        lock.touch(exist_ok=False)
    except FileExistsError:
        for _ in range(120):
            time.sleep(0.5)
            if not lock.exists():
                return run_if_needed(root)
        raise ValueError(tr("migrate.busy", root)) from None
    try:
        if needed(root):  # someone may have finished between the first look and the lock
            print(tr("migrate.done", root, copy=migrate(root).name), file=sys.stderr)
    except (OSError, ValueError, KeyError, sqlite3.Error) as e:
        raise ValueError(tr("migrate.failed", root, why=f"{type(e).__name__}: {e}")) from e
    finally:
        lock.unlink(missing_ok=True)


# ── tests ─────────────────────────────────────────────────────────────
def _old_company(root: Path) -> None:
    """A made-up installation of 0.2.0."""
    n = names()["tables"]
    write = lambda path, text: ((root / path).parent.mkdir(parents=True, exist_ok=True), (root / path).write_text(text, encoding="utf-8"))  # noqa: E731
    rows = {
        "clientes": [{"empresa": "Hotel Mirlo", "etapa": "demo", "prioridad": "alta", "proximo_paso": "Llamar"}, {"empresa": "Taller", "etapa": "no_contactar"}],
        "actividad": [{"que": "por_escribir > demo", "cliente": "1", "tipo": "etapa", "quien": "manu"}, {"que": "Llamó", "cliente": "1", "tipo": "llamada", "quien": "editor"}],
        "tareas": [
            {"tarea": "Proponer", "para": "ventas", "pide": "manu", "estado": "por_hacer", "pedido": "/correo Hotel Mirlo, ya vio la demo: proponerle la prueba gratis", "fija": "no"},
            {"tarea": "Pagar luz", "para": "direccion", "pide": "manu", "estado": "hecho", "pedido": "Pago 1: vence el 2027-01-05.", "fija": "si"},
            {"tarea": "Leer", "para": "editor", "pide": "direccion", "estado": "por_revisar", "pedido": "Mira ventas/fichas/ana.md, empresa/negocio.md y corre `python scripts/org.py lista clientes --etapa por_escribir`. Ventas/marketing va aparte.", "fija": "no"}],
        "por_pagar": [{"concepto": "Luz", "vence": "2027-01-05", "monto": 40.5}],
        "memoria": [{"leccion": "Sin posdata.", "para": "todos", "quien": "direccion", "estado": "activa"}],
    }
    with closing(sqlite3.connect(root / "datos.db")) as c:
        for t, x in n.items():
            c.execute(f"CREATE TABLE {t} (id INTEGER PRIMARY KEY AUTOINCREMENT, {', '.join(f'{k} ' + ('REAL' if k == 'monto' else 'TEXT') + ' NOT NULL DEFAULT ' + ('0' if k == 'monto' else chr(39) * 2) for k in x['columns'])})")
            for row in rows.get(t, []):
                c.execute(f"INSERT INTO {t} ({', '.join(row)}) VALUES ({', '.join('?' * len(row))})", list(row.values()))
        c.execute("INSERT INTO caja (id, fecha, concepto, monto) VALUES (9, '2027-01-01', 'x', 1)")
        c.execute("DELETE FROM caja")
        c.commit()
    write("empresa/empresa.json", '{"nombre": "Pan y Miel", "moneda": "S/", "precios": [290], "impuesto": 18}')
    write("empresa/negocio.md", "# Negocio\n\nVer `ventas/estrategia.md`.\n")
    write("empresa/modelos.json", '{"todos": "codex", "ventas": "claude-opus-5-6", "codex": "gpt"}')
    write("empresa/rutinas.json", '{"activo": true, "desde": 5, "tope": 9, "rutinas": {"semana": {"activa": false, "dias": [2], "hora": "08:00"}}}')
    write("empresa/agentes/ventas.md", "Corre /prospectar y guarda en `bandeja/`.\n")
    write("ventas/fichas/ana.md", "Ana")
    write("semanas/2027-01-04/finanzas.md", "x")
    write("producto/fichas/pagos.md", "x")
    write("bandeja/a.md", "---\ntipo: correo_frio\npara: a@b.pe\nempresa: Hotel Mirlo\nasunto: Para: ti\n---\nHola: tipo de cambio.\n")
    write("bandeja/enviado/b.md", "---\ntipo: mensaje\n---\nHola")
    write("bandeja/enviado/b.antes", '{"id": "1", "empresa": "Hotel Mirlo", "etapa": "por_escribir", "prioridad": "media", "actividad": ["2"]}')
    write(".ejemplo", '{"archivos": ["ventas/fichas/ana.md"], "filas": {"clientes": ["1"]}}')
    ident = "0a1b2c3d-0000-4000-8000-000000000000"
    write(f"app/.datos/{ident}.json", '{"id": "x", "texto": "/correo Hotel Mirlo", "agente": "ventas", "pid": 1, "inicio": 2, "codigo": 0, "visto": true}')
    write(f"app/.datos/{ident}.salida", "{}")
    write("app/.datos/rutinas.json", '{"repaso": {"cuando": 1, "salto": "No"}}')
    write(f"app/.datos/registros/{ident}.jsonl", "{}\n")
    write("videos/demo/guion.csv", "texto,inicio,fin\nHola,0,2\n")
    write("videos/demo/imagenes/1.png", "x")
    write("videos/demo/index.html", "url(../base/letras/fraunces-italica.woff2)")
    write(".historial/HEAD", "x")


def test(root: Path) -> None:
    root.mkdir()
    everything = lambda: {p.relative_to(root).as_posix(): p.read_bytes() for p in root.rglob("*") if p.is_file()}  # noqa: E731
    run_if_needed(root)  # an empty folder has nothing to bring up to date
    assert not everything()
    _old_company(root)
    old = everything()
    # If something fails halfway, nothing changes.
    real = shutil.copytree
    try:
        shutil.copytree = lambda *_a, **_k: (_ for _ in ()).throw(OSError("full disk"))
        base.must_fail(lambda: run_if_needed(root))
    finally:
        shutil.copytree = real
    assert everything() == old
    rename = Path.rename
    try:  # also if it fails when putting the new one in its place
        Path.rename = lambda p, target: (_ for _ in ()).throw(OSError("in use")) if Path(target).name == "sales" else rename(p, target)
        base.must_fail(lambda: run_if_needed(root))
    finally:
        Path.rename = rename
    assert everything() == old, set(everything()) ^ set(old)

    run_if_needed(root)
    run_if_needed(root)  # the second time there is nothing to do
    read = lambda path: (root / path).read_text(encoding="utf-8")  # noqa: E731
    hotel, workshop = base.read("customers", root)
    assert (hotel["company"], hotel["stage"], hotel["priority"], hotel["next_step"], workshop["stage"], workshop["priority"]) == ("Hotel Mirlo", "demo", "high", "Llamar", "do_not_contact", "medium")
    assert [(x["what"], x["type"], x["who"]) for x in base.read("activity", root)] == [("to_contact > demo", "stage", "coordinator"), ("Llamó", "call", "owner")]
    a, b, c = base.read("tasks", root)
    assert (a["brief"], a["about"], a["status"], a["assignee"]) == ("/email Hotel Mirlo, ya vio la demo: proponerle la prueba gratis", "customers:1:demo", "todo", "sales")
    assert (b["about"], b["fixed"], b["assignee"], b["status"]) == ("bills:1", "yes", "owner", "done")
    assert (c["brief"], c["assignee"]) == ("Mira sales/profiles/ana.md, company/business.md y corre `python scripts/org.py list customers --stage to_contact`. Ventas/marketing va aparte.", "owner"), c
    assert base.read("bills", root)[0]["amount"] == 40.5 and base.read("memory", root)[0]["agent"] == "all"
    assert base.add("cash", {"item": "x", "date": "2027-01-01", "amount": "1", "type": "income"}, root, date(2027, 1, 1)) == "10"  # the used numbers are not repeated
    assert json.loads(read("company/company.json")) == {"name": "Pan y Miel", "currency": "S/", "prices": [290], "tax": 18, "language": "es"}
    assert json.loads(read("company/models.json")) == {"all": "codex", "sales": "claude-opus-5-6", "codex": "gpt"}
    assert json.loads(read("company/routines.json")) == {"active": True, "since": 5, "cap": 9, "routines": {"week": {"enabled": False, "days": [2], "clock": "08:00"}}}
    assert read("company/agents/sales.md") == "Corre /prospect y guarda en `drafts/`.\n" and "`sales/strategy.md`" in read("company/business.md")
    assert read("drafts/a.md") == "---\ntype: cold_email\nto: a@b.pe\ncompany: Hotel Mirlo\nsubject: Para: ti\n---\nHola: tipo de cambio.\n"
    assert json.loads(read("drafts/sent/b.before")) == {"id": "1", "company": "Hotel Mirlo", "stage": "to_contact", "priority": "medium", "activity": ["2"]}
    assert json.loads(read(".example")) == {"files": ["sales/profiles/ana.md"], "rows": {"customers": ["1"]}}
    ident = next((root / "app/.data").glob("*-*.json")).stem
    assert json.loads(read(f"app/.data/{ident}.json")) == {"id": "x", "text": "/email Hotel Mirlo", "agent": "sales", "pid": 1, "start": 2, "exitCode": 0, "seen": True}
    assert json.loads(read("app/.data/routines.json")) == {"check-in": {"when": 1, "skipped": "No"}} and (root / f"app/.data/logs/{ident}.jsonl").exists() and (root / f"app/.data/{ident}.out").exists()
    assert read("videos/demo/script.csv").startswith("text,start,end\n") and (root / "videos/demo/frames/1.png").exists() and "fonts/fraunces-italic.woff2" in read("videos/demo/index.html")
    assert all((root / x).exists() for x in ("weeks/2027-01-04/finance.md", "product/specs/pagos.md", ".history/HEAD"))
    assert not any((root / x).exists() for x in ("datos.db", "empresa", "ventas", ".historial", "app/.datos", LOCK, STAGE))
    assert new_text("/contenido pieza 1", root) == "/content piece 1" and new_text("Una pieza 2", root) == "Una pieza 2"
    # The originals stay whole, except for what is only renamed.
    kept = {p.relative_to(root / BEFORE).as_posix(): p.read_bytes() for p in (root / BEFORE).rglob("*") if p.is_file()}
    assert kept == {k: v for k, v in old.items() if not k.startswith(("videos/", ".historial/"))}, set(kept) ^ set(old)
    sqlite3.connect(root / "datos.db").close()
    base.must_fail(lambda: run_if_needed(root))  # both databases: the person decides
