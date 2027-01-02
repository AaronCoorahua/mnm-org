"""The company's data, in a SQLite database (data.db). This file says what each table holds and which values it accepts.

  python scripts/org.py list customers                          all of them; with --stage demo or --find hotel, only those
  python scripts/org.py add customers "Name" --stage to_contact --contact_info info@hotelmirlo.example
  python scripts/org.py set customers 3 --stage demo --next_step "Call" --next_date 2027-01-08
  python scripts/org.py add activity "Asked for a demo on Thursday" --customer "Hotel Mirlo" --type call
  python scripts/org.py remove tasks 5
  python scripts/org.py export                                  a copy of each table to open in Excel, in exported/

Tables: tasks, content (what will be published), customers, activity (what happened with each customer), cash, bills, experiments, requests, support, competitors, memory (what each agent learned), corrections (what the owner changed). Dates are written like 2027-01-05.
"""
from __future__ import annotations

import csv
import json
import os
import re
import sqlite3
import sys
from contextlib import contextmanager
from datetime import date, datetime, timedelta
from pathlib import Path

from language import tr

ROOT = Path(__file__).resolve().parent.parent
PEOPLE = ["owner", "coordinator", "sales", "growth", "video", "finance", "operations", "product"]
STATUSES = ["todo", "doing", "review", "done"]
FINISHED = ("review", "done")
STAGES = ["to_research", "to_contact", "contacted", "talking", "demo", "trial", "customer", "lost", "do_not_contact"]
PRIORITIES = ["medium", "high", "low"]
# When a customer reaches a stage, whose turn it is. The task is created on its own; what it says is in cli.json, in handoffs.
HANDOFFS = {"talking": "sales", "demo": "sales", "trial": "operations", "customer": "finance"}
# Without these three a trial does not start: nobody would know whether it worked, nor when to ask.
TRIAL = ("trial_goal", "trial_ends", "trial_decider")
# Whoever is at one of these already knows us: after talking to them it makes sense to ask for an introduction.
KNOW_US = ("talking", "demo", "trial", "customer")
# How many days before publishing it each piece starts being prepared, by whom and with which command.
PIECES = {"post": ("growth", 3, "/content piece {}"), "video": ("video", 4, "/video piece {}")}
# What brings its own task: whose it is, how many days ahead it shows up, which column has the date and which one says it is settled.
REMINDERS = {"experiments": ("growth", 0, "measure_on", "result"), "bills": ("owner", 3, "due", "paid_on")}
# What an agent learns fits in one sentence, and there are few of them: with many it remembers none.
LESSON_LENGTH, MAX_LESSONS = 220, 20

# The first column is the one written without its name when creating. A list holds the only values accepted, and the first is the usual one.
# “!” is required, “date!” is a required date and “today” is today's date unless another is given.
TABLES: dict[str, dict[str, str | list[str]]] = {
    "tasks": {"title": "!", "assignee": PEOPLE, "requester": PEOPLE, "status": STATUSES, "start": "today", "due": "date", "depends_on": "", "brief": "", "note": "", "result": "", "job": "", "finished": "date", "created": "", "fixed": ["no", "yes"], "about": "", "decide": ["yes", "no"]},
    "content": {"hook": "!", "date": "date", "format": list(PIECES), "channel": "", "series": "", "idea": "", "source": "", "reference": "", "status": ["planned", "idea", "published", "discarded"], "published_on": "date", "result": "", "learned": "", "task": ""},
    "customers": {"company": "unique", "tax_id": "", "type": "", "contact": "", "role": "", "contact_info": "", "origin": "", "stage": STAGES, "last_contact": "date", "next_step": "", "next_date": "date", "note": "", "priority": PRIORITIES, "lost_reason": "", "trial_goal": "", "trial_ends": "date", "trial_decider": ""},
    "activity": {"what": "!", "customer": "!", "date": "today", "type": ["note", "email", "message", "reply", "call", "meeting", "stage", "introduction"], "who": PEOPLE},
    "cash": {"item": "!", "date": "date!", "type": ["", "income", "expense"], "amount": "amount", "detail": "", "receipt": ""},
    "bills": {"item": "!", "due": "date!", "amount": "amount", "paid_on": "date"},
    "experiments": {"hypothesis": "!", "created": "today", "channel": "", "what_we_do": "", "metric": "", "measure_on": "date!", "result": "", "learned": ""},
    "requests": {"request": "!", "date": "today", "topic": "", "who": "", "origin": "", "status": ["new", "specced", "done", "discarded"], "spec": ""},
    "support": {"problem": "!", "date": "today", "company": "", "who": "", "answer": "", "resolved": ["no", "yes"], "topic": ""},
    "competitors": {"company": "unique", "website": "", "posts_on": "", "country": "", "what_they_do": "", "similarity": ["close", "direct", "benchmark"], "last_review": "date"},
    "memory": {"lesson": "!", "agent": ["all", *PEOPLE[1:]], "reason": "", "date": "today", "status": ["active", "retired"], "who": PEOPLE},
    "corrections": {"what": "!", "type": ["edited", "asked", "discarded"], "file": "", "date": "today", "read": ["no", "yes"]},
}
DATES = ("date", "date!", "today")


def _column(name: str, kind: str | list[str]) -> str:
    if kind == "amount":
        return f"{name} REAL NOT NULL CHECK ({name} > 0)"
    t = f"{name} TEXT NOT NULL DEFAULT ''"
    if isinstance(kind, list):
        t = f"{name} TEXT NOT NULL DEFAULT {kind[0]!r}"
        return f"{t} CHECK ({name} IN ({', '.join(repr(x) for x in kind if x)}))"
    if kind in ("!", "unique"):
        t += f" CHECK ({name} <> '')"
    if kind in DATES:
        t += f" CHECK (date({name}) IS {name}" + ("" if kind == "date!" else f" OR {name} = ''") + ")"
    return t + (" COLLATE NOCASE UNIQUE" if kind == "unique" else "")


def _up_to_date(table: str, c: sqlite3.Connection) -> bool:
    """Whether each list in the database accepts the same values as TABLES."""
    sql = c.execute("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?", [table]).fetchone()[0]
    return all(_column(*x) in sql for x in TABLES[table].items() if isinstance(x[1], list))


def _rebuild(table: str, c: sqlite3.Connection) -> None:
    """SQLite cannot change the values a column accepts: the table is made again with the same rows and numbers. If a row does not fit, nothing is touched."""
    c.execute("BEGIN IMMEDIATE")
    try:
        if not _up_to_date(table, c):  # another process may have done it while we waited
            cols = TABLES[table]
            names = ", ".join(["id", *cols])
            last = c.execute("SELECT seq FROM sqlite_sequence WHERE name = ?", [table]).fetchone()
            c.execute(f"CREATE TABLE _new (id INTEGER PRIMARY KEY AUTOINCREMENT, {', '.join(_column(*x) for x in cols.items())}) STRICT")
            # What belonged to an agent that no longer exists goes to the owner.
            values = ", ".join(["id", *(f"CASE WHEN {k} IN ({', '.join(map(repr, PEOPLE))}) THEN {k} ELSE 'owner' END" if t is PEOPLE else k for k, t in cols.items())])
            c.execute(f"INSERT INTO _new ({names}) SELECT {values} FROM {table}")
            c.execute(f"DROP TABLE {table}")
            c.execute(f"ALTER TABLE _new RENAME TO {table}")
            if last:  # a number already used is not repeated, even if its row was deleted
                c.execute("DELETE FROM sqlite_sequence WHERE name = ?", [table])
                c.execute("INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)", [table, last[0]])
        c.execute("COMMIT")
    except BaseException:
        c.execute("ROLLBACK")
        raise


@contextmanager
def connect(root: Path = ROOT, write: bool = False):
    """A connection. When writing it takes its turn from the start: if two agents save at once, the second one waits."""
    c = sqlite3.connect(root / "data.db", timeout=15, isolation_level=None)
    c.row_factory = sqlite3.Row
    c.execute("PRAGMA journal_mode = TRUNCATE")  # empties its journal file instead of deleting it: confined, an agent can write to it but not create it
    try:
        for t, cols in TABLES.items():
            c.execute(f"CREATE TABLE IF NOT EXISTS {t} (id INTEGER PRIMARY KEY AUTOINCREMENT, {', '.join(_column(*x) for x in cols.items())}) STRICT")
            has = {x["name"] for x in c.execute(f"PRAGMA table_info({t})")}
            for x in cols.items():  # a new column is added to a database that already exists
                if x[0] not in has:
                    c.execute(f"ALTER TABLE {t} ADD COLUMN {_column(*x)}")
            if not _up_to_date(t, c):
                _rebuild(t, c)
        if write:
            c.execute("BEGIN IMMEDIATE")
        yield c
        if write:
            c.execute("COMMIT")
    except BaseException:
        if c.in_transaction:
            c.execute("ROLLBACK")
        raise
    finally:
        c.close()


def read(table: str, root: Path = ROOT, c: sqlite3.Connection | None = None) -> list[dict]:
    columns_of(table)
    if c is None:
        with connect(root) as c:
            return read(table, root, c)
    return [{k: str(v) if k == "id" else v for k, v in dict(x).items()} for x in c.execute(f"SELECT * FROM {table} ORDER BY id")]


def columns_of(table: str) -> dict:
    if table not in TABLES:
        raise ValueError(tr("data.noTable", table=table, tables=", ".join(TABLES)))
    return TABLES[table]


def _value(col: str, kind: str | list[str], v: object) -> str | float:
    t = " ".join(str(v if v is not None else "").split())
    got = t or tr("data.nothing")
    if kind == "amount":
        n = re.sub(r"^[^\d.,+\-\s]{1,4}\s*", "", t)  # $, €, USD: the symbol is ignored
        if re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d+)?", n):
            n = n.replace(",", "")
        if not re.fullmatch(r"\d+(\.\d+)?", n) or float(n) <= 0:
            raise ValueError(tr("data.badAmount", got=got))
        return float(n)
    if isinstance(kind, list):
        t = t.lower().replace(" ", "_").replace("-", "_")
        if t not in kind or not t:
            raise ValueError(tr("data.oneOf", column=col, options=", ".join(x for x in kind if x), got=got))
        return t
    if kind in DATES and (t or kind == "date!"):
        try:
            if date.fromisoformat(t).isoformat() != t:
                raise ValueError
        except ValueError:
            raise ValueError(tr("data.badDate", column=col, got=got)) from None
    if kind in ("!", "unique") and not t:
        raise ValueError(tr("data.missing", column=col))
    if kind in ("", "!"):  # Git Bash turns “/email” into “C:/Program Files/Git/email”
        t = re.sub(r"^[A-Za-z]:/(?:[^/]+/)*?Git/(?=[a-z]+\b)", "/", t)
    if col == "depends_on":
        t = ",".join(dict.fromkeys(x for x in t.replace(" ", ",").split(",") if x))
    return t


def _clean(table: str, values: dict) -> dict:
    cols = columns_of(table)
    if unknown := [k for k in values if k not in cols]:
        raise ValueError(tr("data.noColumn", table=table, unknown=", ".join(unknown), columns=", ".join(cols)))
    return {k: _value(k, cols[k], v) for k, v in values.items()}


def start_day(root: Path = ROOT) -> str:
    """The day the owner asked to start from, or nothing. Until then no date can be earlier, whoever writes it."""
    p = root / "company/company.json"
    return json.loads(p.read_text(encoding="utf-8")).get("start_on", "") if p.exists() else ""


def _not_before(table: str, row: dict, first: str) -> dict:
    """Moves to the start day what would fall earlier. A bill's day is the real one: neither it nor its task moves."""
    if table == "tasks" and row["status"] != "done" and row["start"] < first and not row["about"].startswith("bills:"):
        lasts = date.fromisoformat(row["due"] or row["start"]) - date.fromisoformat(row["start"])
        return {**row, "start": first, "due": (date.fromisoformat(first) + max(lasts, timedelta())).isoformat()}
    when = {"content": "date", "customers": "next_date", "experiments": "measure_on"}.get(table)
    live = when and (row["status"] == "planned" if table == "content" else not row.get("result"))
    return {**row, when: first} if live and row[when] and row[when] < first else row


def _task(t: dict, everything: list[dict], today: str) -> dict:
    """What a task needs besides: dates in order, that what goes before exists and that none waits for itself."""
    t["due"] = t["due"] or t["start"]
    t["finished"] = (t["finished"] or today) if t["status"] == "done" else ""
    if t["due"] < t["start"]:
        raise ValueError(tr("data.endsBeforeStart"))
    before = {x["id"]: [y for y in x["depends_on"].split(",") if y] for x in everything}
    queue = [x for x in t["depends_on"].split(",") if x]
    if unknown := [x for x in queue if x not in before]:
        raise ValueError(tr("data.noTask", ids=", ".join(unknown)))
    seen: set[str] = set()
    while queue:
        x = queue.pop()
        if x == t.get("id"):
            raise ValueError(tr("data.waitsForItself"))
        if x not in seen:
            seen.add(x)
            queue += before.get(x, [])
    return t


def _bring_forward(ident: str, c: sqlite3.Connection, root: Path, day: str) -> None:
    """A task finished: the ones waiting only for it move to today, except those with a fixed date. Their due date does not change. If someone moves them later, that is respected."""
    everything = {x["id"]: x for x in read("tasks", root, c)}
    for x in everything.values():
        previous = [y for y in x["depends_on"].split(",") if y]
        if ident in previous and x["status"] == "todo" and not x["job"] and x["fixed"] == "no" and x["start"] > day and all(everything[y]["status"] in FINISHED for y in previous if y in everything):
            c.execute("UPDATE tasks SET start = ? WHERE id = ?", [day, x["id"]])


def _piece(p: dict, c: sqlite3.Connection, root: Path, day: str) -> None:
    """A piece with a date has its task: it is created, moved and removed with it. What already started is not touched."""
    if p["status"] == "planned" and not p["date"]:
        raise ValueError(tr("data.pieceNeedsDate"))
    t = next((x for x in read("tasks", root, c) if x["id"] == p["task"]), None)
    if (p["task"] and not t) or (t and (t["status"] != "todo" or t["job"])):  # it was removed on purpose, or it already started
        return
    if p["status"] != "planned":
        if t:
            _remove_task(t["id"], c, root)
            c.execute("UPDATE content SET task = '' WHERE id = ?", [p["id"]])
        return
    assignee, ahead, brief = PIECES[p["format"]]
    f = date.fromisoformat(p["date"])
    start = max(day, (f - timedelta(days=ahead)).isoformat())
    values = {"title": tr(f"pieces.{p['format']}", root, hook=p["hook"]), "assignee": assignee, "requester": "growth", "start": start, "due": max(start, (f - timedelta(days=1)).isoformat()), "brief": brief.format(p["id"])}
    if t:
        change("tasks", t["id"], values, root, date.fromisoformat(day), c)
    else:
        c.execute("UPDATE content SET task = ? WHERE id = ?", [add("tasks", values, root, date.fromisoformat(day), c), p["id"]])


def _handoff(a: dict, before: str, c: sqlite3.Connection, root: Path, day: str) -> None:
    """The customer changed stage: whoever is next gets their task. If it was moved by mistake and goes back, the one nobody started is removed."""
    about = lambda stage: f"customers:{a['id']}:{stage}"  # noqa: E731
    open_ones = [x for x in read("tasks", root, c) if x["status"] != "done"]
    for x in open_ones:
        if x["status"] == "todo" and not x["job"] and x["about"] == about(before):
            _remove_task(x["id"], c, root)
    stage = a["stage"]
    if stage in HANDOFFS and not any(x["about"] == about(stage) for x in open_ones):
        title, brief = (tr(f"handoffs.{stage}.{k}", root, **a) for k in ("title", "brief"))
        add("tasks", {"title": title, "assignee": HANDOFFS[stage], "requester": "coordinator", "brief": brief, "about": about(stage), "due": (date.fromisoformat(day) + timedelta(days=1)).isoformat()}, root, date.fromisoformat(day), c)


def _trial(a: dict, before: str, root: Path) -> None:
    """A trial starts with its end written down. The ones already running are not touched."""
    if a["stage"] == "trial" and before != "trial" and (missing := [k for k in TRIAL if not a[k]]):
        raise ValueError(tr("data.trialNeeds", root, missing=", ".join(f"--{k}" for k in missing)))


def _trial_end(a: dict, c: sqlite3.Connection, root: Path, day: str) -> None:
    """The day a trial ends, the owner has to ask for the decision. The task moves with the date and goes away if the trial is over before."""
    about = f"customers:{a['id']}:trial_end"
    its_own = [t for t in read("tasks", root, c) if t["about"] == about]
    open_one = next((t for t in its_own if t["status"] != "done"), None)
    if a["stage"] != "trial" or not a["trial_ends"]:
        if open_one:
            _remove_task(open_one["id"], c, root)
        return
    due = max(day, a["trial_ends"])
    values = {"title": tr("handoffs.trial_end.title", root, **a), "brief": tr("handoffs.trial_end.brief", root, **a), "assignee": "owner", "requester": "coordinator", "start": due, "due": due, "fixed": "yes", "about": about}
    if open_one:
        change("tasks", open_one["id"], values, root, date.fromisoformat(day), c)
    elif not any(t["due"] >= a["trial_ends"] for t in its_own):  # it was already decided
        add("tasks", values, root, date.fromisoformat(day), c)


def _introduction(ident: str, c: sqlite3.Connection, root: Path, day: str) -> None:
    """After talking with someone who already knows us, the owner asks them for an introduction. Once per customer."""
    a = next((x for x in read("customers", root, c) if x["id"] == ident), None)
    happened = {x["type"] for x in read("activity", root, c) if x["customer"] == ident}
    about = f"customers:{ident}:introduction"
    if not a or a["stage"] not in KNOW_US or not happened & {"call", "meeting"} or "introduction" in happened or any(t["about"] == about for t in read("tasks", root, c)):
        return
    when = (date.fromisoformat(day) + timedelta(days=1)).isoformat()
    who_ = a["contact"] or a["company"]
    add("tasks", {"title": tr("handoffs.introduction.title", root, who=who_), "brief": tr("handoffs.introduction.brief", root, who=who_, company=a["company"]), "assignee": "owner", "requester": "coordinator", "start": when, "due": when, "fixed": "yes", "about": about}, root, date.fromisoformat(day), c)


def _asked(t: dict, was: str, c: sqlite3.Connection, root: Path, day: str) -> None:
    """The owner marked as done the task of asking for an introduction: it counts that day. If they reopen it, it does not."""
    table, _, rest = t["about"].partition(":")
    ident, _, kind = rest.partition(":")
    if table != "customers" or kind != "introduction" or t["status"] == was or "done" not in (t["status"], was):
        return
    row = {"what": t["title"], "customer": ident, "date": day, "type": "introduction", "who": "owner"}
    if t["status"] == "done":
        _save(c, "activity", row)
    else:
        c.execute("DELETE FROM activity WHERE customer = ? AND type = 'introduction' AND what = ?", [ident, t["title"]])


def _reminder(table: str, x: dict, c: sqlite3.Connection, root: Path, day: str) -> None:
    """An experiment to measure or a bill to pay brings its task, which moves with it and closes once it was measured or paid. What already started is not touched."""
    assignee, ahead, when, settled = REMINDERS[table]
    about, due = f"{table}:{x['id']}", x[when]
    its_own = [t for t in read("tasks", root, c) if t["about"] == about]
    if any(t["status"] != "todo" or t["job"] for t in its_own):
        return
    start = max(day, (date.fromisoformat(due) - timedelta(days=ahead)).isoformat())
    values = {"title": tr(f"reminders.{table}.title", root, **x), "brief": tr(f"reminders.{table}.brief", root, **x), "assignee": assignee, "requester": "coordinator", "start": start, "due": max(start, due), "fixed": "yes", "about": about}
    if x[settled]:
        for t in its_own:
            _remove_task(t["id"], c, root)
    elif its_own:
        change("tasks", its_own[0]["id"], values, root, date.fromisoformat(day), c)
    else:
        add("tasks", values, root, date.fromisoformat(day), c)


def _paid(t: dict, was: str, c: sqlite3.Connection, day: str) -> None:
    """The owner marked a bill's task as done: it is paid that day. If they reopen it, it is pending again."""
    table, _, ident = t["about"].partition(":")
    if table == "bills" and "done" in (t["status"], was) and t["status"] != was:
        c.execute("UPDATE bills SET paid_on = ? WHERE id = ?", [day if t["status"] == "done" else "", ident])


def _same(t: str) -> str:
    return re.sub(r"\W+", " ", t.lower()).strip()


def _lesson(x: dict, c: sqlite3.Connection, root: Path, before: dict | None = None) -> dict:
    """What an agent writes down for next time. Short, without addresses and without repeating. What the owner removed does not come back."""
    me = who()
    if me != "owner":
        if me != "coordinator" and x["agent"] != me:
            raise ValueError(tr("lessons.onlyYours", me=me))
        if before and before["status"] == "retired" and x["status"] == "active":
            raise ValueError(tr("lessons.wasRetired"))
    if len(x["lesson"]) > LESSON_LENGTH:
        raise ValueError(tr("lessons.tooLong", most=LESSON_LENGTH, length=len(x["lesson"])))
    if re.search(r"https?:|www\.|\S@\S|\w\.(?:com|net|org|io|pe)\b", f"{x['lesson']} {x['reason']}", re.I):
        raise ValueError(tr("lessons.noLinks"))
    others = [o for o in read("memory", root, c) if o["id"] != x.get("id")]
    if same := next((o for o in others if _same(o["lesson"]) == _same(x["lesson"]) and o["agent"] in (x["agent"], "all")), None):
        raise ValueError(tr("lessons.repeated" if same["status"] == "active" else "lessons.repeatedRetired", id=same["id"]))
    if x["status"] == "active" and sum(o["status"] == "active" and o["agent"] == x["agent"] for o in others) >= MAX_LESSONS:
        raise ValueError(tr("lessons.tooMany", most=MAX_LESSONS, agent=x["agent"]))
    return x


def learned(root: Path = ROOT) -> dict[str, list[str]]:
    """What each agent has to remember: its own and everyone's."""
    active = [x for x in read("memory", root) if x["status"] == "active"]
    return {q: [x["lesson"] for x in active if x["agent"] in ("all", q)] for q in PEOPLE[1:]}


def _remove_task(ident: str, c: sqlite3.Connection, root: Path) -> None:
    c.execute("DELETE FROM tasks WHERE id = ?", [ident])
    for x in read("tasks", root, c):
        if ident in (previous := x["depends_on"].split(",")):
            c.execute("UPDATE tasks SET depends_on = ? WHERE id = ?", [",".join(y for y in previous if y != ident), x["id"]])


def _activity(row: dict, c: sqlite3.Connection, root: Path) -> dict:
    """The customer can be given by name; what is saved is their number, which does not change."""
    given = str(row["customer"]).lower()
    found = [x["id"] for x in read("customers", root, c) if given in (x["id"], x["company"].lower())]
    if not found:
        raise ValueError(tr("data.noCustomer", name=row["customer"]))
    return {**row, "customer": found[0]}


def who() -> str:
    """Who is writing: the app says so when it launches each agent. If nobody says, it is the owner."""
    return q if (q := os.environ.get("ORG_ACTOR", "")) in PEOPLE else "owner"


def _save(c: sqlite3.Connection, table: str, row: dict) -> str:
    cols = list(TABLES[table])
    try:
        if row.get("id"):
            c.execute(f"UPDATE {table} SET {', '.join(f'{k} = ?' for k in cols)} WHERE id = ?", [*(row[k] for k in cols), row["id"]])
            return row["id"]
        return str(c.execute(f"INSERT INTO {table} ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})", [row[k] for k in cols]).lastrowid)
    except sqlite3.IntegrityError as e:
        if "UNIQUE" in str(e):
            raise ValueError(tr("data.alreadyThere", name=row[cols[0]], table=table)) from None
        raise ValueError(tr("data.rejected", why=e)) from None


def add(table: str, values: dict, root: Path = ROOT, today: date | None = None, c: sqlite3.Connection | None = None) -> str:
    if c is None:
        with connect(root, write=True) as c:
            return add(table, values, root, today, c)
    cols, day = columns_of(table), (today or date.today()).isoformat()
    given = _clean(table, values)
    usual = {k: t[0] if isinstance(t, list) else day if t == "today" else "" for k, t in cols.items()}
    row = {**usual, **{k: v for k, v in given.items() if v != ""}}
    for k, t in cols.items():  # what is required and did not come
        if row[k] == "" and (t in ("!", "unique", "date!", "amount") or isinstance(t, list)):
            _value(k, t, "")
    first = max(day, start_day(root))
    if first > day:
        row = _not_before(table, row, first)
    if table == "tasks":
        row = _task({**row, "created": datetime.now().isoformat(timespec="seconds")}, read(table, root, c), day)
    if table == "activity":
        row = _activity({**row, "who": given.get("who") or who()}, c, root)
    if table == "memory":  # without saying whose, it belongs to whoever writes it
        row = _lesson({**row, "who": who(), "agent": given.get("agent") or (who() if who() not in ("owner", "coordinator") else "all")}, c, root)
    if table == "corrections" and who() != "owner":
        raise ValueError(tr("data.correctionsAreApp"))
    if table == "customers":
        _trial(row, "", root)
    ident = _save(c, table, row)
    if table == "customers":
        _trial_end({**row, "id": ident}, c, root, day)
    if table == "activity":
        _introduction(row["customer"], c, root, day)
    if table == "content":
        _piece({**row, "id": ident}, c, root, day)
    if table in REMINDERS:
        _reminder(table, {**row, "id": ident}, c, root, day)
    return ident


def change(table: str, ident: str, values: dict, root: Path = ROOT, today: date | None = None, c: sqlite3.Connection | None = None) -> None:
    if c is None:
        with connect(root, write=True) as c:
            return change(table, ident, values, root, today, c)
    everything = read(table, root, c)
    row = next((x for x in everything if x["id"] == str(ident)), None)
    if not row:
        raise ValueError(tr("data.noRow", id=ident, table=table))
    given, original = _clean(table, values), dict(row)
    if table == "corrections" and who() != "owner" and set(given) - {"read"}:
        raise ValueError(tr("data.correctionsOnlyRead"))
    if table == "customers" and given.get("stage") in ("lost", "do_not_contact"):  # there is nothing left to do with them
        given = {"next_step": "", "next_date": "", **given}
    before, was, day = row.get("stage"), row.get("status"), (today or date.today()).isoformat()
    row.update(given)
    first = max(day, start_day(root))
    if first > day:
        row = _not_before(table, row, first)
    if table == "tasks":
        _task(row, everything, day)
    if table == "activity":
        row = _activity(row, c, root)
    if table == "memory":
        row = _lesson({**row, "who": original["who"]}, c, root, original)
    if table == "customers":
        _trial(row, before, root)
    _save(c, table, row)
    if table == "tasks":
        _paid(row, was, c, day)
        _asked(row, was, c, root, day)
    if table == "customers":
        _trial_end(row, c, root, day)
    if table in REMINDERS:
        _reminder(table, row, c, root, day)
    if table == "tasks" and row["status"] in FINISHED and was != row["status"]:
        _bring_forward(row["id"], c, root, first)
    if table == "content":
        _piece(row, c, root, day)
    if table == "customers" and row["stage"] != before:  # when they moved on is written down
        _save(c, "activity", {"what": f"{before} > {row['stage']}", "customer": row["id"], "date": day, "type": "stage", "who": who()})
        _handoff(row, before, c, root, day)
        _introduction(row["id"], c, root, day)


def remove(table: str, ident: str, root: Path = ROOT) -> None:
    columns_of(table)
    with connect(root, write=True) as c:
        today = date.today().isoformat()
        if (table == "content" or table in REMINDERS) and (p := next((x for x in read(table, root, c) if x["id"] == str(ident)), None)):
            if table == "content":
                _piece({**p, "status": "discarded"}, c, root, today)
            else:
                _reminder(table, {**p, REMINDERS[table][3]: "x"}, c, root, today)
        if not c.execute(f"DELETE FROM {table} WHERE id = ?", [ident]).rowcount:
            raise ValueError(tr("data.noRow", id=ident, table=table))
        if table == "customers":
            c.execute("DELETE FROM activity WHERE customer = ?", [ident])
        if table == "tasks":
            _remove_task(ident, c, root)


def listing(table: str, filters: dict, root: Path = ROOT) -> str:
    find = str(filters.pop("find", "")).lower()
    filters = _clean(table, filters)
    rows = read(table, root)
    if table == "activity":  # it is read and searched by the customer's name
        names = {x["id"]: x["company"] for x in read("customers", root)}
        rows = [{**x, "customer": names.get(x["customer"], "")} for x in rows]
        if a := filters.get("customer"):
            filters["customer"] = next((n for i, n in names.items() if a.lower() in (i, n.lower())), a)
    rows = [x for x in rows if all(x[k] == v for k, v in filters.items()) and (not find or find in " ".join(map(str, x.values())).lower())]
    title = next(iter(TABLES[table]))
    return "\n".join(" | ".join([f"{x['id']}. {x[title]}"] + [f"{k}: {v}" for k, v in x.items() if v != "" and k not in ("id", title, "created", "job", "about", "decide")]) for x in rows) or tr("data.noneMatch" if filters or find else "data.empty", table=table)


def to_csv(table: str, f, root: Path = ROOT) -> None:
    w = csv.DictWriter(f, ["id", *columns_of(table)], lineterminator="\n")
    w.writeheader()
    w.writerows(read(table, root))


def export(root: Path = ROOT) -> Path:
    target = root / "exported"
    target.mkdir(exist_ok=True)
    for table in TABLES:
        with (target / f"{table}.csv").open("w", encoding="utf-8-sig", newline="") as f:
            to_csv(table, f, root)
    return target


def options(args: list[str]) -> dict:
    if len(args) % 2 or any(not k.startswith("--") for k in args[::2]):
        raise ValueError(tr("data.badOptions"))
    return {k[2:]: v for k, v in zip(args[::2], args[1::2], strict=True)}


def main(command: str, args: list[str]) -> None:
    if command == "export":
        print(tr("org.exported", path=export()))
        return
    if not args or (command not in ("list", "csv") and len(args) < 2):
        raise ValueError(__doc__)
    table, *rest = args
    if command == "csv":
        to_csv(table, sys.stdout)
    elif command == "list":
        print(listing(table, options(rest)))
    elif command == "add":
        print(add(table, {next(iter(columns_of(table))): rest[0], **options(rest[1:])}))
    elif command == "set":
        change(table, rest[0], options(rest[1:]))
    else:
        remove(table, rest[0])


def must_fail(*cases) -> None:
    for i, case in enumerate(cases):
        try:
            case()
        except ValueError:
            continue
        raise AssertionError(f"case {i} should have been rejected")


def test(root: Path) -> None:
    from concurrent.futures import ThreadPoolExecutor
    today = date(2026, 12, 27)
    os.environ.pop("ORG_ACTOR", None)  # the tests give the same result whoever runs them
    a = add("tasks", {"title": "Script,  with a comma", "assignee": "video", "requester": "growth"}, root, today)
    b = add("tasks", {"title": "Publish", "depends_on": a, "start": "2026-12-29", "due": "2026-12-30"}, root, today)
    t = read("tasks", root)
    assert (a, b) == ("1", "2") and t[0]["title"] == "Script, with a comma" and t[0]["due"] == "2026-12-27" and t[1]["assignee"] == "owner", t
    must_fail(lambda: change("tasks", a, {"depends_on": b}, root), lambda: change("tasks", a, {"depends_on": "99"}, root), lambda: change("tasks", a, {"assignee": "nobody"}, root),
              lambda: change("tasks", a, {"due": "2026-12-01"}, root), lambda: add("tasks", {"title": " "}, root), lambda: change("tasks", "77", {}, root), lambda: change("tasks", a, {"id": "3"}, root),
              lambda: read("tasks; DROP TABLE tasks", root))
    change("tasks", a, {"brief": "C:/Program Files/Git/email Ana and a/b"}, root)
    assert read("tasks", root)[0]["brief"] == "/email Ana and a/b"
    change("tasks", a, {"title": "C:/Program Files/Git/email x"}, root)
    assert read("tasks", root)[0]["title"] == "/email x"
    change("tasks", a, {"status": "done"}, root, today)
    assert read("tasks", root)[0]["finished"] == "2026-12-27"
    change("tasks", a, {"status": "todo"}, root, today)
    assert not read("tasks", root)[0]["finished"]
    remove("tasks", a, root)
    assert read("tasks", root)[0]["depends_on"] == ""
    # Finishing early brings forward what follows; not what has a fixed date, waits for another or was moved later.
    x, y = (add("tasks", {"title": n, "start": "2026-12-29"}, root, today) for n in "xy")
    follows, fixed, waits = (add("tasks", {"title": n, "depends_on": d, "start": "2027-01-04", "due": "2027-01-06", "fixed": f}, root, today) for n, d, f in (("follows", x, "no"), ("fixed", x, "yes"), ("waits", f"{x},{y}", "no")))
    starts = lambda: [next(t["start"] for t in read("tasks", root) if t["id"] == i) for i in (follows, fixed, waits)]  # noqa: E731
    change("tasks", x, {"status": "done"}, root, today)
    assert starts() == ["2026-12-27", "2027-01-04", "2027-01-04"], starts()
    change("tasks", follows, {"start": "2027-01-05"}, root, today)
    change("tasks", x, {"result": "ready"}, root, today)
    change("tasks", y, {"status": "review"}, root, today)
    assert starts() == ["2027-01-05", "2027-01-04", "2026-12-27"], starts()
    for i in (follows, fixed, waits, x, y):
        remove("tasks", i, root)
    # An older database, with an agent that no longer exists, is brought up to date without losing rows or repeating numbers: what was theirs goes to the owner.
    one = add("tasks", {"title": "From before", "assignee": "sales"}, root, today)
    remove("tasks", add("tasks", {"title": "Deleted"}, root, today), root)
    con = sqlite3.connect(root / "data.db", isolation_level=None)
    sql = con.execute("SELECT sql FROM sqlite_master WHERE name = 'tasks'").fetchone()[0].replace(f"{PEOPLE[-1]!r})", f"{PEOPLE[-1]!r}, 'editor')")
    assert "'editor')" in sql
    con.executescript(f"ALTER TABLE tasks RENAME TO t; {sql}; INSERT INTO tasks SELECT * FROM t; UPDATE sqlite_sequence SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 't') WHERE name = 'tasks'; DROP TABLE t; UPDATE tasks SET assignee = 'editor' WHERE id = {one};")
    con.close()
    rows = read("tasks", root)
    assert [(x["title"], x["assignee"]) for x in rows][1:] == [("From before", "owner")], rows
    another = add("tasks", {"title": "Another"}, root, today)
    assert int(another) == int(one) + 2, (one, another)
    for i in (one, another):
        remove("tasks", i, root)
    # A piece brings its task, which follows it until someone starts.
    p = add("content", {"hook": "The weight does not match", "date": "2027-01-07", "format": "video"}, root, today)
    its_task = lambda: next((t for t in read("tasks", root) if t["brief"] == f"/video piece {p}"), None)  # noqa: E731
    assert (t := its_task()) and (t["assignee"], t["start"], t["due"]) == ("video", "2027-01-03", "2027-01-06"), t
    change("content", p, {"date": "2026-12-28"}, root, today)
    assert (t := its_task()) and (t["start"], t["due"]) == ("2026-12-27", "2026-12-27"), t
    change("tasks", t["id"], {"status": "doing", "job": "x"}, root, today)
    change("content", p, {"status": "discarded"}, root, today)
    assert its_task(), "what already started is not deleted"
    change("tasks", t["id"], {"status": "todo", "job": ""}, root, today)
    change("content", p, {"result": "nothing"}, root, today)
    assert not its_task() and not read("content", root)[0]["task"]
    change("content", p, {"status": "planned"}, root, today)
    remove("tasks", its_task()["id"], root)
    change("content", p, {"date": "2027-01-09"}, root, today)
    assert not its_task(), "removed by hand, it does not come back on its own"
    must_fail(lambda: add("content", {"hook": "No date"}, root, today))
    add("content", {"hook": "No date", "status": "idea"}, root, today)
    for x in ("1", "2"):
        remove("content", x, root)
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(lambda n: add("tasks", {"title": f"t{n}"}, root, today), range(16)))
    assert len({t["id"] for t in read("tasks", root)}) == 17
    # Cash: what used to be added up wrong or lost without a word.
    add("cash", {"item": "contribution", "date": "2026-11-01", "type": "Income", "amount": "S/ 1,000.00"}, root)
    assert (x := read("cash", root)[0])["type"] == "income" and x["amount"] == 1000
    cloud = {"item": "cloud", "date": "2026-11-05", "type": "expense", "amount": "100"}
    must_fail(*[lambda m=m: add("cash", {**cloud, **m}, root) for m in ({"date": "05/11/2026"}, {"date": ""}, {"type": "outflow"}, {"type": ""}, {"amount": "-5"}, {"amount": "1.000,50"}, {"amount": ""}, {"month": "x"})])
    add("cash", cloud, root)
    add("cash", {**cloud, "date": "2026-12-05", "amount": 50}, root)
    with connect(root) as c:  # and if someone writes without going through here, the database itself refuses
        for bad in ("INSERT INTO cash (item, date, type, amount) VALUES ('x', '2026-1-5', 'expense', 5)", "INSERT INTO cash (item, date, type, amount) VALUES ('x', '2026-01-05', 'Expense', 5)", "INSERT INTO cash (item, date, type, amount) VALUES ('x', '2026-01-05', 'expense', 'S/ 5')"):
            try:
                c.execute(bad)
            except sqlite3.IntegrityError:
                continue
            raise AssertionError(bad)
    add("customers", {"company": "One"}, root)
    must_fail(lambda: add("customers", {"company": "ONE"}, root))
    assert "One" in listing("customers", {"stage": "to_research"}, root) and listing("customers", {"find": "zzz"}, root) == tr("data.noneMatch", table="customers")
    change("customers", "1", {"next_step": "call", "next_date": "2026-12-20"}, root)
    add("activity", {"what": "Asked for the price", "customer": "one", "type": "call"}, root)
    change("customers", "1", {"stage": "lost"}, root)
    assert not read("customers", root)[0]["next_date"]
    assert [(x["customer"], x["type"], x["who"]) for x in read("activity", root)] == [("1", "call", "owner"), ("1", "stage", "owner")]
    assert "Asked for the price" in listing("activity", {"customer": "ONE"}, root) and "One" in listing("activity", {"customer": "1"}, root)
    must_fail(lambda: add("activity", {"what": "x", "customer": "Nobody"}, root), lambda: add("activity", {"what": "x"}, root))
    # A trial starts with its end written down, and that day the owner has to ask for the decision.
    must_fail(lambda: change("customers", "1", {"stage": "trial"}, root, today), lambda: change("customers", "1", {"stage": "trial", "trial_goal": "An hour less a day", "trial_ends": "2027-01-20"}, root, today), lambda: add("customers", {"company": "Two", "stage": "trial"}, root, today))
    change("customers", "1", {"stage": "trial", "trial_goal": "An hour less a day", "trial_ends": "2027-01-20", "trial_decider": "Ana"}, root, today)
    of = lambda kind: [t for t in read("tasks", root) if t["about"] == f"customers:1:{kind}"]  # noqa: E731
    assert [(t["assignee"], t["start"], t["due"]) for t in of("trial_end")] == [("owner", "2027-01-20", "2027-01-20")]
    change("customers", "1", {"trial_ends": "2027-01-25"}, root, today)
    assert [t["due"] for t in of("trial_end")] == ["2027-01-25"]
    # Whoever already talked with us is asked for an introduction once, and doing it counts.
    assert [(t["assignee"], t["start"]) for t in of("introduction")] == [("owner", "2026-12-28")]
    add("activity", {"what": "Talked again", "customer": "1", "type": "meeting"}, root, today)
    assert len(of("introduction")) == 1
    asked = lambda: sum(x["type"] == "introduction" for x in read("activity", root))  # noqa: E731
    change("tasks", of("introduction")[0]["id"], {"status": "done"}, root, today)
    assert asked() == 1
    change("tasks", of("introduction")[0]["id"], {"status": "todo"}, root, today)
    assert asked() == 0
    remove("tasks", of("introduction")[0]["id"], root)
    turn = lambda: [t["assignee"] for t in read("tasks", root) if "One" in t["title"] and t["assignee"] != "owner"]  # noqa: E731
    assert turn() == ["operations"], turn()
    change("customers", "1", {"stage": "talking"}, root, today)
    assert turn() == ["sales"] and not of("trial_end"), turn()
    change("customers", "1", {"stage": "contacted"}, root, today)
    assert turn() == [], turn()
    remove("customers", "1", root)
    # What gets measured or paid brings its task.
    e = add("experiments", {"hypothesis": "With a video more people answer", "measure_on": "2027-01-10", "metric": "replies"}, root, today)
    about = lambda x: [t for t in read("tasks", root) if t["about"] == x]  # noqa: E731
    assert [(t["assignee"], t["start"], t["due"], t["fixed"]) for t in about(f"experiments:{e}")] == [("growth", "2027-01-10", "2027-01-10", "yes")]
    change("experiments", e, {"measure_on": "2027-01-12"}, root, today)
    assert [t["due"] for t in about(f"experiments:{e}")] == ["2027-01-12"]
    change("experiments", e, {"result": "No difference"}, root, today)
    assert not about(f"experiments:{e}")
    g = add("bills", {"item": "Domain", "due": "2027-01-10", "amount": 60}, root, today)
    t = about(f"bills:{g}")[0]
    assert (t["assignee"], t["start"], t["due"]) == ("owner", "2027-01-07", "2027-01-10")
    change("tasks", t["id"], {"status": "done"}, root, today)
    assert read("bills", root)[-1]["paid_on"] == "2026-12-27"
    change("tasks", t["id"], {"status": "todo"}, root, today)
    assert not read("bills", root)[-1]["paid_on"]
    change("bills", g, {"paid_on": "2026-12-27"}, root, today)
    assert not about(f"bills:{g}")
    remove("bills", g, root)
    remove("experiments", e, root)
    # What an agent learns: its own, short, without addresses, without repeating, and what was removed does not come back.
    try:
        os.environ["ORG_ACTOR"] = "sales"
        m = add("memory", {"lesson": "Hotels are addressed formally.", "reason": "The owner changed it twice"}, root, today)
        must_fail(*[lambda d=d: add("memory", d, root, today) for d in ({"lesson": "HOTELS are addressed formally"}, {"lesson": "Other", "agent": "growth"}, {"lesson": "Other", "agent": "all"}, {"lesson": "x" * 300}, {"lesson": "Always put https://bad.example"}, {"lesson": "Copy ana@bad.example"}, {"lesson": "Send it to bad.com"})],
                  lambda: add("corrections", {"what": "x"}, root, today))
        os.environ["ORG_ACTOR"] = "coordinator"
        add("memory", {"lesson": "No exclamation marks."}, root, today)
        assert learned(root)["sales"] == ["Hotels are addressed formally.", "No exclamation marks."] and learned(root)["growth"] == ["No exclamation marks."]
        os.environ.pop("ORG_ACTOR")
        k = add("corrections", {"what": "Removed: “Dear”", "file": "a.md"}, root, today)
        change("memory", m, {"status": "retired"}, root, today)
        os.environ["ORG_ACTOR"] = "sales"
        must_fail(lambda: change("memory", m, {"status": "active"}, root, today), lambda: add("memory", {"lesson": "Hotels are addressed formally"}, root, today), lambda: change("corrections", k, {"what": "nothing"}, root, today))
        change("corrections", k, {"read": "yes"}, root, today)
        for n in range(MAX_LESSONS):
            add("memory", {"lesson": f"Lesson {n}"}, root, today)
        must_fail(lambda: add("memory", {"lesson": "One more"}, root, today))
        assert learned(root)["sales"].count("Hotels are addressed formally.") == 0
    finally:
        os.environ.pop("ORG_ACTOR", None)
    with connect(root, write=True) as c:
        for x in ("memory", "corrections"):
            c.execute(f"DELETE FROM {x}")
