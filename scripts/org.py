"""The organization's sums and checks. Agents read and write; the numbers and the permissions come from here.

Usage (from the project folder):
  python scripts/org.py status            how the company is doing today
  python scripts/org.py check FILE        a draft in drafts/, before showing it to the person
  python scripts/org.py reading SCRIPT    whether each text of a video can be read in time (script.csv: text,start,end)
  python scripts/org.py calc "950/(345-90*2.5)"   one operation
  python scripts/org.py list | add | set | remove | csv | export   the company's data (see scripts/data.py)
  python scripts/org.py start_on 2027-01-02   nothing begins before that day: moves what is earlier and holds the routines. “none” removes it
  python scripts/org.py search "text" --in FOLDER   in the files, staying away from keys (see scripts/search.py)
  python scripts/org.py save | rebuild                             the history (see scripts/backup.py)
  python scripts/org.py test              tests of this file

To get started:
  python scripts/org.py language es       the language of the app and of the agents: en or es
  python scripts/org.py init              creates the company files that are missing. It overwrites nothing
  python scripts/org.py example           fills everything with a made-up company, to look at the app with data
  python scripts/org.py example remove    deletes that example and leaves you with a blank one

What the app uses:
  python scripts/org.py learned                  what each agent has to remember, in JSON
  python scripts/org.py all                      what the app shows, in JSON
  python scripts/org.py sent FILE                the owner already sent it: archives it and brings the customer up to date
  python scripts/org.py discard FILE             takes it out of drafts without deleting it
  python scripts/org.py restore FILE             puts it back in drafts
  python scripts/org.py sign FILE NAME PHONE LINKEDIN   saves the signature and adds it to the draft
"""
from __future__ import annotations

import ast
import csv
import json
import operator
import os
import re
import sys
from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path

import backup
import data as base
import language
import migrate
import private
import search
from language import tr

ROOT = Path(__file__).resolve().parent.parent
CLOSED = {"lost", "do_not_contact"}
DRAFT_TYPES = ("email", "cold_email", "message", "post", "proposal", "support")


def sounds_fake(text: str, root: Path = ROOT) -> list[dict]:
    """What to change so it sounds like a person, with the exact phrase. The strong signs are always flagged; the loose words, only when they pile up."""
    style = language.style(root)
    e = [{"id": "sounds_fake", "text": tr("check.soundsFake", root, what=x["what"], phrase=" ".join(m[0].split())[:80])} for x in style["fake"] if (m := re.search(x["find"], text, re.I | re.M)) and m[0].strip()]
    loose = sorted({x.lower() for x in re.findall(style["brochure"], text, re.I)})
    if len(loose) >= 2:
        e.append({"id": "brochure", "text": tr("check.brochure", root, words=", ".join(loose))})
    return e


def company(root: Path = ROOT) -> dict:
    """What the app needs to know about the company without reading a text: name, currency, prices and tax. From company/company.json."""
    p = root / "company/company.json"
    return {"name": tr("org.myCompany", root), "currency": "$", "prices": [], "tax": 0, "words": "", **(json.loads(p.read_text(encoding="utf-8")) if p.exists() else {})}


def as_date(t: str) -> date | None:
    try:
        return date.fromisoformat(t)
    except ValueError:
        return None


def status(root: Path = ROOT, today: date | None = None) -> str:
    today = today or date.today()
    s, cur = [f"# Status on {today.isoformat()}"], company(root)["currency"]
    if (first := base.start_day(root)) > today.isoformat():
        s += ["", f"**The owner asked that everything starts on {first}.** Nothing is for today and nothing is late. Do not propose or schedule anything before."]

    customers = base.read("customers", root)
    n = Counter(x["stage"] for x in customers)
    s += ["", "## Sales", ", ".join(f"{e.replace('_', ' ')}: {n[e]}" for e in base.STAGES if n[e]) or "No companies yet."]
    active = [x for x in customers if x["stage"] not in CLOSED]
    for x in sorted((x for x in active if (f := as_date(x["next_date"])) and f <= today), key=lambda x: x["next_date"]):
        days = (today - as_date(x["next_date"])).days
        s.append(f"- Due today: {x['company']}, {x['next_step']}" + (f" ({days} days late)" if days else ""))
    for x in active:
        if x["stage"] not in ("to_research", "to_contact") and not as_date(x["next_date"]):
            s.append(f"- No next step with a date: {x['company']} ({x['stage']})")

    s += ["", "## The owner's list, in order", "The app shows them this same list. It is today's except where it says a later day.", *(owner_list(root, today) or ["Nothing waiting for them."])]
    s += ["", "## Plan", *plan(root, today)]
    s += ["", "## Pace", *[f"- {x['what']}: {x['count']} of {x['goal']} this week" + (f", {x['scheduled']} more scheduled" if x["scheduled"] else "") for x in pace(root, today)], *gaps(root, today)]

    s += ["", "## Money"]
    cash = base.read("cash", root)
    if not cash:
        s.append("No movements recorded: the balance and how long it lasts cannot be worked out.")
    else:
        amount = lambda x: x["amount"] * (1 if x["type"] == "income" else -1)  # noqa: E731
        balance = sum(map(amount, cash))
        month = [x for x in cash if x["date"][:7] == today.isoformat()[:7]]
        came, went = (sum(x["amount"] for x in month if x["type"] == t) for t in ("income", "expense"))
        s.append(f"Balance {cur} {balance:,.2f}. This month {cur} {came:,.2f} came in and {cur} {went:,.2f} went out.")
        closed = sorted({x["date"][:7] for x in cash if x["date"][:7] < today.isoformat()[:7]})[-3:]
        if closed:
            # What the owners put in is not income of the business: its item is “contribution”, or the same word in another language.
            put_in = {x.lower() for x in language.in_all("org.contribution")}
            net = -sum(amount(x) for x in cash if x["date"][:7] in closed and x["item"].lower() not in put_in) / len(closed)
            s.append(f"Average net spend of {len(closed)} closed month(s): {cur} {net:,.2f}. " + (f"Enough for {balance / net:.1f} months." if net > 0 and balance > 0 else ""))
    s += [f"- Due on {x['due']}: {x['item']}, {cur} {x['amount']:,.2f}" for x in base.read("bills", root) if not x["paid_on"] and (f := as_date(x["due"])) and (f - today).days <= 14]

    s += ["", "## Growth experiments"]
    experiments = base.read("experiments", root)
    running = [x for x in experiments if not x["result"]]
    s.append(f"{len(running)} running, {len(experiments) - len(running)} with a result.")
    s += [f"- Time to measure: {x['id']}, {x['hypothesis']}" for x in running if (f := as_date(x["measure_on"])) and f <= today]

    s += ["", "## Product requests"]
    requests = [x for x in base.read("requests", root) if x["status"] not in ("done", "discarded")]
    s += [f"- {t}: {c} time(s)" for t, c in Counter(x["topic"] or x["request"] for x in requests).most_common(5)] or ["No open requests."]

    days = {x["id"]: x["date"] for x in base.read("content", root)}
    s += ["", "## Drafts: waiting for the owner's decision"]
    s += [draft_line(x, today, days.get(x["header"].get("piece"), "")) for x in drafts(root)] or ["Nothing pending."]
    s += ["", "## What happened lately", *(lately(root, today) or ["Nothing in the last three days."])]
    return "\n".join(s)


SOON = 3  # days ahead that are already worth seeing
LETTERS = ("email", "cold_email", "message")
NEAR = ("talking", "demo", "trial", "customer")  # closest to buying, or already buying


def drafts(root: Path = ROOT) -> list[dict]:
    """What is waiting in drafts/, latest first. `newer` is the letter that came after it for the same customer: only one of the two should go out."""
    found, last = [], {}
    for p in sorted((root / "drafts").glob("*.md"), key=lambda p: (p.stat().st_mtime, p.name), reverse=True):
        header, body = parts(p.read_text(encoding="utf-8-sig"))
        x = {"file": p.name, "date": datetime.fromtimestamp(p.stat().st_mtime).isoformat(), "header": header, "body": body.strip()}
        who = header.get("company", "").lower()
        if who and header.get("type") in LETTERS:
            if who in last:
                x["newer"] = last[who]
            last.setdefault(who, p.name)
        found.append(x)
    return found


def draft_line(x: dict, today: date, goes: str = "") -> str:
    h, days = x["header"], (today - date.fromisoformat(x["date"][:10])).days
    about = ", ".join(v for v in (h.get("type"), f"to {h['to']}" if h.get("to") else "", h.get("company"), f"“{h['subject']}”" if h.get("subject") else "") if v)
    return f"- {x['file']}: {about or 'no header'} ({f'goes out on {goes}' if goes else f'written {days} days ago'})" + (f". Replaced: {x['newer']} is newer and goes to the same customer. Only one should go out." if x.get("newer") else "")


DATED = r"(?:\d{1,2}[-/]\d{1,2}[-/]\d{4}|\d{4}-\d{2}-\d{2})"


def undated(to: str) -> str:
    """Who a text is for, without the day: that is in the calendar, and a copy here stays old when the day changes."""
    t = re.sub(rf"(?:\b(?:el|on|para el|for)\s+)?{DATED}\s*,?\s*", "", to)
    return re.sub(r"\s*\(\s*\)", "", t).strip(" ,")


def start_on(day: str, root: Path = ROOT, today: date | None = None) -> str:
    """The owner says from which day everything begins. It is kept, so that what is written later respects it too, and what was earlier moves: tasks, customers, experiments and drafts to that day; posts, one per day in the order they had."""
    today, p = today or date.today(), root / "company/company.json"
    settings = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
    settings.pop("start_on", None)
    save = lambda: p.write_text(json.dumps(settings, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")  # noqa: E731
    if day == "none":
        save()
        return "There is no start day any more. The dates stay as they are."
    if not as_date(day) or day < today.isoformat():
        raise ValueError(f"The start day has to be a date from today on, like {today.isoformat()}.")
    settings["start_on"] = day
    p.parent.mkdir(parents=True, exist_ok=True)
    save()
    moved = Counter()
    with base.connect(root, write=True) as c:
        pieces = [x for x in base.read("content", root, c) if x["status"] == "planned"]
        taken, free = {x["date"] for x in pieces if x["date"] >= day}, date.fromisoformat(day)
        for x in sorted((x for x in pieces if x["date"] < day), key=lambda x: (x["date"], int(x["id"]))):
            while free.isoformat() in taken:
                free += timedelta(days=1)
            taken.add(free.isoformat())
            base.change("content", x["id"], {"date": free.isoformat()}, root, today, c)
            moved["posts"] += 1
        early = {"tasks": lambda x: x["status"] != "done" and x["start"] < day and not x["about"].startswith("bills:"), "customers": lambda x: "" < x["next_date"] < day, "experiments": lambda x: not x["result"] and "" < x["measure_on"] < day}
        for table, is_early in early.items():
            for x in [x for x in base.read(table, root, c) if is_early(x)]:
                # A start day of today holds nothing back later, so what was late is moved here.
                base.change(table, x["id"], {k: v for k, v in base._not_before(table, x, day).items() if k in ("start", "due", "next_date", "measure_on")}, root, today, c)
                moved[table] += 1
    for f in (root / "drafts").glob("*.md"):
        text, stat = f.read_text(encoding="utf-8-sig"), f.stat()
        to = parts(text)[0].get("to", "")
        if undated(to) != to:
            f.write_text(text.replace(to, undated(to), 1), encoding="utf-8", newline="\n")
            os.utime(f, ns=(stat.st_atime_ns, stat.st_mtime_ns))  # which draft is the newest does not change
            moved["drafts with an old day"] += 1
    bills = [x for x in base.read("bills", root) if not x["paid_on"] and x["due"] < day]
    return f"Everything starts on {day}. Moved: {', '.join(f'{n} {k}' for k, n in moved.items()) or 'nothing, it was already in place'}." + "".join(f"\nNot moved, its day is the real one: {x['item']}, {x['due']}." for x in bills)


def agenda(root: Path = ROOT, today: date | None = None) -> list[dict]:
    """What only the owner can do, in the order it is worth doing. Today, the Plan and `status` all take it from here, so that nobody tells them to start with something else.

    Each thing appears once: a customer's next step carries its draft. `now` is what can be done today; the rest comes later, like a post on the day it is published.
    First the important customers closest to buying, then by date, and last what is low priority or was replaced by something newer."""
    today = today or date.today()
    now, limit = today.isoformat(), (today + timedelta(days=SOON)).isoformat()
    first = max(now, base.start_day(root))  # before the day the owner chose, nothing is for now
    letters, pieces, rows = drafts(root), {x["id"]: x for x in base.read("content", root)}, []
    tasks = {x["id"]: x for x in base.read("tasks", root)}
    waits = lambda t: any(tasks[i]["status"] != "done" for i in t["depends_on"].split(",") if i in tasks)  # noqa: E731
    mine = [x for x in tasks.values() if x["assignee"] == "owner" and x["status"] != "done" and not waits(x) and x["start"] <= limit]
    customers = [x for x in base.read("customers", root) if x["stage"] not in CLOSED]
    rank = lambda x: 2 if x["priority"] == "low" else 0 if x["priority"] == "high" and x["stage"] in NEAR else 1  # noqa: E731
    names = lambda task, x: not task["about"].startswith("customers:") and re.search(rf"(?<!\w){re.escape(x['company'])}(?!\w)", task["title"], re.I)  # noqa: E731
    for x in customers:
        letter = next((b for b in letters if b["header"].get("company", "").lower() == x["company"].lower() and b["header"].get("type") != "post"), None)
        # If a task of theirs already names the customer, the task is the next step: it is not said twice.
        due = x["next_date"] if x["next_step"] and as_date(x["next_date"]) and x["next_date"] <= limit and not any(names(t, x) for t in mine) else ""
        if letter:
            letters.remove(letter)
        elif not due or x["stage"] in ("to_research", "to_contact"):
            continue  # Nothing for the owner yet: the first message is prepared by Sales.
        title = x["next_step"] if due else letter["header"].get("subject", "")
        if letter and x["stage"] in ("to_research", "to_contact") and as_date(x["next_date"]):
            due = x["next_date"]  # A first email waits for its day, like a post. To someone already talking, the sooner the better.
            letter = {**letter, "waits": due > now}
        rows.append({"kind": "customer", "id": x["id"], "title": title, "company": x["company"], "date": due, "now": not letter.get("waits") if letter else due <= now, "file": letter["file"] if letter else "", "rank": rank(x)})
    for x in mine:
        about = next((c for c in customers if names(x, c) or x["about"] == f"customers:{c['id']}:trial_end"), None)
        rows.append({"kind": "task", "id": x["id"], "title": x["title"], "company": about["company"] if about else "", "date": x["due"] if x["start"] <= now else x["start"], "now": x["start"] <= now, "file": "", "rank": rank(about) if about else 1})
    for b in letters:
        h, piece = b["header"], pieces.get(b["header"].get("piece"), {})
        rows.append({"kind": "draft", "id": b["file"], "title": h.get("subject") or piece.get("hook", ""), "company": h.get("company", ""), "date": piece.get("date", ""), "now": piece.get("date", "") <= now, "file": b["file"], "rank": 2 if b.get("newer") else 1})
    for p in pieces.values():
        # Two days after going out there is something to tell, and Growth plans with it. After two weeks nobody is asked any more.
        if p["status"] == "published" and not p["result"] and (out := as_date(p["published_on"])) and 2 <= (today - out).days <= 14:
            rows.append({"kind": "piece", "id": p["id"], "title": p["hook"], "company": "", "date": "", "now": True, "file": "", "rank": 2})
    if first > now:
        real = {x["id"] for x in tasks.values() if x["about"].startswith("bills:")}
        rows = [x if x["kind"] == "task" and x["id"] in real else {**x, "now": False, "date": max(x["date"], first)} for x in rows]
    kinds = ("customer", "task", "draft", "piece")
    rows.sort(key=lambda x: (not x["now"], *((x["rank"], x["date"] or now) if x["now"] else (x["date"], x["rank"])), kinds.index(x["kind"])))
    return [{k: v for k, v in x.items() if k != "rank"} for x in rows]


def owner_list(root: Path, today: date) -> list[str]:
    def line(x: dict) -> str:
        what = {"customer": ": ".join(v for v in (x["company"], x["title"]) if v), "task": f"{x['title']} (task {x['id']})", "draft": f"Review {x['file']}" + (f", “{x['title']}”" if x["title"] else ""), "piece": f"Tell how “{x['title']}” went (piece {x['id']})"}[x["kind"]]
        late = (today - date.fromisoformat(x["date"])).days if x["date"] else 0
        when = "" if not x["date"] else f", {late} days late" if late > 0 else ", for today" if not late else f", for {x['date']}"
        return what + when + (f". The draft is ready: {x['file']}" if x["kind"] == "customer" and x["file"] else "")
    return [f"{n}. {line(x)}" for n, x in enumerate(agenda(root, today), 1)]


def lately(root: Path, today: date) -> list[str]:
    """What happened with customers and what was finished, so that nobody proposes what is already done."""
    since, short = (today - timedelta(days=SOON)).isoformat(), lambda t: " ".join(t.split())[:200]
    names = {x["id"]: x["company"] for x in base.read("customers", root)}
    happened = [(x["date"], f"{names.get(x['customer'], x['customer'])}, {x['type']}: {short(x['what'])}") for x in base.read("activity", root)]
    happened += [(x["finished"][:10], f"{x['assignee']} finished “{x['title']}”" + (f": {short(x['result'])}" if x["result"] else "")) for x in base.read("tasks", root) if x["status"] == "done" and x["finished"]]
    return [f"- {d}. {what}" for d, what in sorted((x for x in happened if x[0] >= since), key=lambda x: x[0], reverse=True)[:15]]


PACE = ("introductions", "conversations", "outreach", "post", "video")


def week_goals(root: Path) -> dict:
    """How much we want to do each week, from company/pace.json. The owner decides it."""
    p = root / "company/pace.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def pace(root: Path = ROOT, today: date | None = None) -> list[dict]:
    """How the week is going, Monday to Sunday, against what we set out to do."""
    today = today or date.today()
    monday = today - timedelta(days=today.weekday())
    this_week = lambda f: monday.isoformat() <= f <= (monday + timedelta(days=6)).isoformat()  # noqa: E731
    pieces, happened = base.read("content", root), [x for x in base.read("activity", root) if this_week(x["date"])]
    with_ = lambda *types: len({x["customer"] for x in happened if x["type"] in types})  # noqa: E731
    count = {"outreach": with_("email", "message"), "conversations": with_("reply", "call", "meeting"), "introductions": sum(x["type"] == "introduction" for x in happened), **{f: sum(x["format"] == f and x["status"] == "published" and this_week(x["published_on"]) for x in pieces) for f in base.PIECES}}
    scheduled = {f: sum(x["format"] == f and x["status"] == "planned" and this_week(x["date"]) for x in pieces) for f in base.PIECES}
    return [{"what": tr(f"pace.{k}", root), "count": count[k], "goal": n, "scheduled": scheduled.get(k, 0)} for k, n in week_goals(root).items() if k in PACE]


def gaps(root: Path, today: date) -> list[str]:
    """What is still missing in the calendar of the next two weeks."""
    s, pieces = [], [x for x in base.read("content", root) if x["status"] in ("planned", "published")]
    for n in (1, 2):
        monday = today + timedelta(days=7 * n - today.weekday())
        end = monday + timedelta(days=6)
        there = Counter(x["format"] for x in pieces if monday.isoformat() <= x["date"] <= end.isoformat())
        missing = [f"{goal - there[k]} {tr(f'pace.{k}', root).lower()}" for k, goal in week_goals(root).items() if k in base.PIECES and there[k] < goal]
        s += [f"- Week of {monday.isoformat()}, missing in the calendar: {' and '.join(missing)}"] if missing else []
    return s


def plan(root: Path, today: date) -> list[str]:
    """The open tasks that are already due to start, and the ones of the next days."""
    open_ones = [t for t in base.read("tasks", root) if t["status"] != "done"]
    now = [t for t in open_ones if t["start"] <= today.isoformat()]
    soon = [t for t in open_ones if today.isoformat() < t["start"] <= (today + timedelta(days=SOON)).isoformat()]
    return [f"{len(open_ones)} open, {len(now)} should be under way."] + [f"- {t['id']}. {t['title']} ({t['assignee']}, {t['status']}" + (f", late since {t['due']})" if t["due"] < today.isoformat() else ")") for t in now] + [f"- Starts on {t['start']}: {t['id']}. {t['title']} ({t['assignee']})" for t in soon]


def parts(t: str) -> tuple[dict, str]:
    m = re.match(r"---\r?\n(.*?)\r?\n---\r?\n?(.*)", t, re.S)
    if not m:
        return {}, t
    return {k.strip(): v.strip().strip('"') for k, _, v in (x.partition(":") for x in m[1].splitlines()) if k.strip()}, m[2]


def prices(e: dict) -> set[float]:
    """Every amount the company can say without asking: the prices in company.json, with and without tax."""
    plain = {float(x) for x in e["prices"]}
    return plain | {round(x * (1 + e["tax"] / 100), 2) for x in plain}


def numbers(t: str) -> set[float]:
    """The figures in a text. “1 890”, “1,890.00” and “1890” are the same one."""
    return {float(re.sub(r"[ ,](?=\d{3}(?!\d))", "", x).replace(",", ".")) for x in re.findall(r"\d{1,3}(?:[ ,]\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?", t)}


def check(path: Path, root: Path = ROOT) -> list[dict]:
    """What is wrong with a draft. Each thing has an id, the same in every language, and what to tell whoever wrote it."""
    header, body = parts(path.read_text(encoding="utf-8-sig"))
    kind, whole = header.get("type", ""), f"{header.get('subject', '')}\n{body}"
    style, e = language.style(root), []

    def flag(ident: str, key: str, **values: object) -> None:
        e.append({"id": ident, "text": tr(f"check.{key}", root, **values)})

    if kind not in DRAFT_TYPES:
        flag("type", "type", types=", ".join(DRAFT_TYPES))
    if kind != "post" and not header.get("to"):
        flag("to", "to")
    if undated(header.get("to", "")) != header.get("to", ""):
        flag("date", "dateInTo")
    if m := re.findall(r"[·→]", whole):
        flag("symbols", "symbols", symbols=" ".join(sorted(set(m))))
    if re.search("[\u00ab\u00bb]", whole):
        flag("quotes", "quotes")
    if m := re.findall(r"\[[^\]\n]{2,60}\](?!\()", whole):
        flag("blanks", "blanks", blanks=", ".join(sorted(set(m))))
    e += sounds_fake(whole, root)
    if kind in ("email", "cold_email", "message", "support"):
        if m := re.search(style["stiff"], whole, re.I):
            flag("stiff", "stiff", phrase=m[0])
        if kind != "support" and re.match(r"(?:re|rv|fwd?) ?:", header.get("subject", ""), re.I):
            flag("fake_reply", "fakeReply")
    if m := re.search(style["promises"], whole, re.I):
        flag("promise", "promise", phrase=m[0])
    if kind in ("post", "cold_email") and (m := [x["tax_id"] for x in base.read("customers", root) if x["tax_id"] and x["tax_id"] in whole]):
        flag("tax_id", "taxId", ids=", ".join(m))
    # A figure is fine if it is one of our prices or if the source says it. Having “sources” without that figure is not enough.
    ours = company(root)
    cur, valid, said = ours["currency"], prices(ours), numbers(header.get("sources", ""))
    if odd := [x for x in re.findall(rf"{re.escape(cur)} ?(\d[\d ,.]*\d|\d)", whole) if not numbers(x) <= valid | said]:
        flag("amounts", "amounts", amounts=", ".join(f"{cur} {x}" for x in odd))
    if odd := [x for x in re.findall(r"(\d+(?:[.,]\d+)?) ?(?:%|percent\b|per cent\b|por ciento\b)", whole) if not numbers(x) <= said]:
        flag("percentages", "percentages", numbers=", ".join(odd))
    known = [x for x in base.read("customers", root) if header.get("company") and x["company"].lower() == header["company"].lower()]
    if any(x["stage"] == "do_not_contact" for x in known):
        flag("do_not_contact", "doNotContact")
    if kind == "cold_email":
        if not known:
            flag("not_listed", "notListed")
        if any(x["last_contact"] for x in known):
            flag("already_written", "alreadyWritten")
        if not header.get("subject"):
            flag("subject", "subject")
        if len(re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", header.get("to", ""))) != 1:
            flag("one_address", "oneAddress")
        if (n := len(re.split(rf"\n\s*(?:{style['closings']})[^\n]{{0,12}}\n", body)[0].split())) > 120:
            flag("too_long", "tooLong", words=n)
        signature = sender(root)
        missing = [k for k in SIGNATURE if not signature.get(k)]
        if missing:
            flag("signature", "noSignature")
        elif signature_block(signature, ours["name"]) not in body:
            flag("signature_missing", "signatureMissing", closing=tr("org.closing", root), block=signature_block(signature, ours["name"]))
    return e


def reading(path: Path) -> list[str]:
    """Each still text: 0.3 s per word plus 1 s, and never less than 2 s."""
    with path.open(encoding="utf-8-sig", newline="") as f:
        g = [(x["text"], float(x["end"]) - float(x["start"])) for x in csv.DictReader(f)]
    return [tr("org.readingShort", text=t, lasts=f"{d:.1f}", needs=f"{m:.1f}") for t, d in g if d + 1e-6 < (m := max(2, 0.3 * len(t.split()) + 1))]


OPERATIONS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv, ast.USub: operator.neg}


def calc(text: str) -> float:
    """Adds, subtracts, multiplies and divides. Nothing else: it runs no code."""
    def v(n: ast.AST) -> float:
        if isinstance(n, ast.Constant) and isinstance(n.value, (int, float)):
            return n.value
        if isinstance(n, ast.BinOp) and type(n.op) in OPERATIONS:
            return OPERATIONS[type(n.op)](v(n.left), v(n.right))
        if isinstance(n, ast.UnaryOp) and type(n.op) in OPERATIONS:
            return OPERATIONS[type(n.op)](v(n.operand))
        raise ValueError(tr("org.onlyNumbers"))
    return v(ast.parse(text, mode="eval").body)


def move(name: str, source: str, target: str, root: Path) -> Path:
    """Moves a draft between the folders of drafts/ without overwriting another. Only takes a name, never a path."""
    if Path(name).name != name or not name.endswith(".md"):
        raise ValueError(tr("org.badName"))
    origin, destination = root / source / name, root / target / name
    if not origin.is_file():
        raise ValueError(tr("org.draftGone"))
    destination.parent.mkdir(exist_ok=True)
    n = 2
    while destination.exists():
        destination, n = destination.with_name(f"{Path(name).stem}-{n}.md"), n + 1
    return origin.rename(destination)


def _new_notes(c, root: Path, do) -> list[str]:
    """What was noted in `activity` while doing something, to be able to undo it."""
    before = {x["id"] for x in base.read("activity", root, c)}
    do()
    return [x["id"] for x in base.read("activity", root, c) if x["id"] not in before]


def sent(name: str, root: Path = ROOT, today: date | None = None) -> None:
    """Archives it and brings the customer up to date. Both things or neither: if it cannot be moved, the customer stays as they were."""
    today = today or date.today()
    p = root / "drafts" / Path(name).name
    header = parts(p.read_text(encoding="utf-8-sig"))[0] if p.is_file() else {}
    with base.connect(root, write=True) as c:
        found = [x for x in base.read("customers", root, c) if header.get("company") and x["company"].lower() == header["company"].lower()]
        if found and header.get("type") in ("email", "cold_email", "message", "proposal"):
            x, cold = found[0], header["type"] == "cold_email"

            def note() -> None:
                base.change("customers", x["id"], {
                    "last_contact": today.isoformat(), "stage": "contacted" if x["stage"] in ("to_research", "to_contact") else x["stage"],
                    "next_step": tr("org.seeIfCold" if cold else "org.seeIf", root), "next_date": (today + timedelta(days=14 if cold else 5)).isoformat()}, root, today, c)
                base.add("activity", {"what": tr("org.youWrote", root, what=header.get("subject") or tr("org.aMessage", root)), "customer": x["id"], "date": today.isoformat(), "type": "message" if header["type"] == "message" else "email"}, root, today, c)
            notes = _new_notes(c, root, note)
            move(name, "drafts", "drafts/sent", root).with_suffix(".before").write_text(json.dumps({**x, "activity": notes}, ensure_ascii=False), encoding="utf-8")
        else:
            if piece := _piece_of(header, root, c):
                base.change("content", piece, {"status": "published", "published_on": today.isoformat()}, root, today, c)
            move(name, "drafts", "drafts/sent", root)


def _piece_of(header: dict, root: Path, c) -> str:
    """The piece of the calendar a draft belongs to, or nothing."""
    return next((x["id"] for x in base.read("content", root, c) if x["id"] == header.get("piece")), "")


def discard(name: str, root: Path = ROOT) -> None:
    """Takes it out of drafts and writes it down: that the owner does not want it also teaches."""
    p = root / "drafts" / Path(name).name
    header, body = parts(p.read_text(encoding="utf-8-sig")) if p.is_file() else ({}, "")
    move(name, "drafts", "drafts/discarded", root)
    base.add("corrections", {"what": tr("org.discarded", root, what=header.get("subject") or name, start=" ".join(body.split())[:300]), "type": "discarded", "file": name}, root)


def restore(name: str, root: Path = ROOT) -> None:
    """Puts back in drafts something discarded or sent. If it had been marked as sent, the company goes back to how it was."""
    was_sent = (root / "drafts/sent" / Path(name).name).is_file()
    move(name, "drafts/sent" if was_sent else "drafts/discarded", "drafts", root)
    with base.connect(root, write=True) as c:
        c.execute("DELETE FROM corrections WHERE file = ? AND type = 'discarded' AND read = 'no'", [name])
    before = (root / "drafts/sent" / name).with_suffix(".before")
    if was_sent and before.is_file():
        row = json.loads(before.read_text(encoding="utf-8"))
        notes, ident = row.pop("activity", []), row.pop("id")
        with base.connect(root, write=True) as c:
            notes += _new_notes(c, root, lambda: base.change("customers", ident, row, root, None, c))
            c.executemany("DELETE FROM activity WHERE id = ?", [(n,) for n in notes])
        before.unlink()
    elif was_sent:
        with base.connect(root, write=True) as c:
            if piece := _piece_of(parts((root / "drafts" / name).read_text(encoding="utf-8-sig"))[0], root, c):
                base.change("content", piece, {"status": "planned", "published_on": ""}, root, None, c)


SIGNATURE = ("name", "phone", "linkedin")


def signature_block(signature: dict, name: str) -> str:
    """The name is a link: the app copies it ready to paste into an email."""
    return f"[{signature['name']} | LinkedIn]({signature['linkedin']})\n{name}\n{signature['phone']}"


def sender(root: Path = ROOT) -> dict:
    p = root / "company" / "sender.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def sign(name: str, *values: str, root: Path = ROOT) -> None:
    """Saves the signature and puts it at the end of the draft."""
    signature = dict(zip(SIGNATURE, (" ".join(v.split()) for v in values), strict=True))
    if not all(signature.values()) or len(re.sub(r"\D", "", signature["phone"])) < 7 or not re.fullmatch(r"https://([a-z]+\.)?linkedin\.com/in/[\w%-]+/?", signature["linkedin"]) or re.search(r"[\[\]]", signature["name"]):
        raise ValueError(tr("org.badSignature"))
    p = root / "drafts" / Path(name).name
    if not p.is_file():
        raise ValueError(tr("org.draftGone"))
    (root / "company/sender.json").write_text(json.dumps(signature, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    t = p.read_text(encoding="utf-8-sig").rstrip()
    # Whatever the agent left as a closing is replaced by the full signature.
    body = re.split(rf"\n\s*(?:{language.style(root)['closings']}),?[ \t]*\n?(?=[^\n]*(?:\n[^\n]*){{0,6}}$)", t)[0].rstrip()
    p.write_text(f"{body}\n\n{tr('org.closing', root)}\n\n{signature_block(signature, company(root)['name'])}\n", encoding="utf-8", newline="\n")


def goal(root: Path = ROOT) -> str:
    """The sentence under “The number that matters now” in company/goals.md, whatever language its heading is in."""
    p = root / "company/goals.md"
    headings = "|".join(map(re.escape, language.in_all("templates.numberHeading")))
    m = re.search(rf"## (?:{headings})\s+(.+)", p.read_text(encoding="utf-8")) if p.exists() else None
    return m[1].replace("**", "").strip() if m else ""


# ── getting started and the example ───────────────────────────────────
MARK = ".example"  # which files and rows the example brought, to be able to remove only that


def _dated(t: str, today: date) -> str:
    """{today}, {today+3} and {today-2} become the date."""
    return re.sub(r"\{today([+-]\d+)?\}", lambda m: (today + timedelta(days=int(m[1] or 0))).isoformat(), t)


def _template(which: str, root: Path, today: date, overwrite: bool = False, lang: str | None = None) -> dict[str, str]:
    """Copies a template to the folder, with its dates in place, also in the names. Returns what it wrote."""
    source, done = language.templates(which, lang, root), {}
    for p in sorted(source.rglob("*")):
        path = _dated(p.relative_to(source).as_posix(), today)
        if not p.is_file() or path == "data.json" or ((root / path).exists() and not overwrite):
            continue
        (root / path).parent.mkdir(parents=True, exist_ok=True)
        done[path] = _dated(p.read_text(encoding="utf-8"), today)
        (root / path).write_text(done[path], encoding="utf-8", newline="\n")
    return done


def init(root: Path = ROOT, today: date | None = None) -> list[str]:
    """Creates what is missing to work. What already exists is not touched."""
    return list(_template("empty", root, today or date.today()))


def choose_language(lang: str, root: Path = ROOT) -> None:
    """Changes the language of the app and the agents. The company files nobody has written in yet change with it; the rest stays as you wrote it."""
    if lang not in language.languages():
        raise ValueError(tr("org.noLanguage", root, languages=", ".join(language.languages())))
    settings = root / "company/company.json"
    mine = json.loads(settings.read_text(encoding="utf-8")) if settings.exists() else {}
    source, target = language.templates("empty", None, root), language.templates("empty", lang)
    untouched = json.loads((source / "company/company.json").read_text(encoding="utf-8")) == {k: v for k, v in mine.items() if k != "language"}
    for p in sorted(target.rglob("*")):
        path = p.relative_to(target)
        old, now = source / path, root / path
        if p.is_file() and path.as_posix() != "company/company.json" and (not now.exists() or (old.exists() and now.read_text(encoding="utf-8") == old.read_text(encoding="utf-8"))):
            now.parent.mkdir(parents=True, exist_ok=True)
            now.write_text(p.read_text(encoding="utf-8"), encoding="utf-8", newline="\n")
    if untouched or not mine:
        mine = json.loads((target / "company/company.json").read_text(encoding="utf-8"))
    settings.parent.mkdir(parents=True, exist_ok=True)
    settings.write_text(json.dumps({**mine, "language": lang}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


def introduced(root: Path = ROOT) -> bool:
    """Whether what the company does was already told: until then the agents have nothing to talk about."""
    p, blanks = root / "company/business.md", tuple(language.in_all("templates.toFill"))
    return p.exists() and not any(x.startswith(blanks) for x in p.read_text(encoding="utf-8").splitlines())


def example(root: Path = ROOT, today: date | None = None) -> None:
    """Fills the app with a made-up company. Only if there is nothing of yours yet."""
    today = today or date.today()
    if (root / MARK).exists():
        raise ValueError(tr("org.exampleOn", root))
    if introduced(root) or any(base.read(t, root) for t in base.TABLES):
        raise ValueError(tr("org.exampleNotEmpty", root))
    rows = json.loads(_dated((language.templates("example", None, root) / "data.json").read_text(encoding="utf-8"), today))
    with base.connect(root, write=True) as c:
        c.execute("DELETE FROM sqlite_sequence")  # Everything is empty: it counts from 1 again, because the example's rows name each other by number.
        for table, xs in rows.items():
            for x in xs:
                base.add(table, x, root, today, c)
        ids = {t: [x["id"] for x in base.read(t, root, c)] for t in base.TABLES}
    lang = language.chosen(root)
    files = list(_template("example", root, today, overwrite=True))  # what is there is the empty template
    if lang:  # the example brings its own company.json: the language chosen stays
        p = root / "company/company.json"
        p.write_text(json.dumps({**json.loads(p.read_text(encoding="utf-8")), "language": lang}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    (root / MARK).write_text(json.dumps({"files": files, "rows": ids}, ensure_ascii=False), encoding="utf-8")


def remove_example(root: Path = ROOT, today: date | None = None) -> None:
    """Removes what the example brought and nothing else. Before that it saves a version in the history."""
    if not (root / MARK).exists():
        raise ValueError(tr("org.exampleOff", root))
    backup.save("Before removing the example", root)
    brought, lang = json.loads((root / MARK).read_text(encoding="utf-8")), language.chosen(root)
    with base.connect(root, write=True) as c:
        for table, ids in brought["rows"].items():
            c.executemany(f"DELETE FROM {base.columns_of(table) and table} WHERE id = ?", [(i,) for i in ids])
        # What was learned with the example was about that company, not yours.
        c.execute("DELETE FROM memory")
        c.execute("DELETE FROM corrections")
        # What was noted about a customer of the example goes with them.
        c.execute("DELETE FROM activity WHERE customer NOT IN (SELECT CAST(id AS TEXT) FROM customers)")
    for path in brought["files"]:
        (root / path).unlink(missing_ok=True)
    (root / MARK).unlink()
    if lang:
        choose_language(lang, root)
    init(root, today)


def everything(root: Path = ROOT) -> dict:
    def draft(p: Path) -> dict:
        header, body = parts(p.read_text(encoding="utf-8-sig"))
        return {"file": p.name, "date": datetime.fromtimestamp(p.stat().st_mtime).isoformat(), "header": header, "body": body.strip()}
    waiting = [{**x, "warnings": check(root / "drafts" / x["file"], root)} for x in drafts(root)]
    done = [draft(p) for p in (root / "drafts/sent").glob("*.md")]
    by_date = lambda x: x["date"]  # noqa: E731
    return {
        "today": date.today().isoformat(),
        "startsOn": first if (first := base.start_day(root)) > date.today().isoformat() else "",
        "company": company(root)["name"],
        "language": language.chosen(root),
        "introduced": introduced(root),
        "example": (root / MARK).exists(),
        "drafts": waiting,
        "agenda": agenda(root),
        "sent": sorted(done, key=by_date, reverse=True),
        "customers": base.read("customers", root),
        "activity": base.read("activity", root)[::-1],
        "stages": base.STAGES,
        "tasks": base.read("tasks", root),
        "content": base.read("content", root),
        "pace": pace(root),
        "memory": base.read("memory", root)[::-1],
        "toLearn": [x["date"] for x in base.read("corrections", root) if x["read"] == "no"],
        "goal": goal(root),
    }


def test_language(lang: str, r: Path, today: date) -> None:
    """The checks have to work the same in every language: the good letter passes and each fault is caught. The letter and the faults are in style.json, next to the rules they test."""
    (r / "company").mkdir(parents=True)
    (r / "drafts").mkdir()
    (r / "company/company.json").write_text(json.dumps({"name": "The Test", "currency": "S/", "prices": [290, 1890], "tax": 18, "language": lang}), encoding="utf-8")
    for x in ({"company": "New", "stage": "to_contact", "tax_id": "20512345671"}, {"company": "Old", "stage": "contacted", "last_contact": "2026-12-01", "next_step": "call", "next_date": "2026-12-20"}, {"company": "Enough", "stage": "do_not_contact", "next_date": "2026-01-01"}):
        base.add("customers", x, r)
    sample = language.style(r)["test"]
    signature = {"name": "Ana Paz", "phone": "+51 555 010 203", "linkedin": "https://www.linkedin.com/in/ana/"}
    b = r / "drafts/a.md"
    good = f"---\ntype: cold_email\ncompany: New\nto: a@b.pe\nsubject: {sample['subject']}\n---\nXX {sample['body']}\n\n{tr('org.closing', r)}\n\n{signature_block(signature, 'The Test')}\n"
    b.write_text(good, encoding="utf-8")
    ids = lambda: [x["id"] for x in check(b, r)]  # noqa: E731
    assert "signature" in ids()
    b.write_text(good.split(tr("org.closing", r))[0] + tr("org.closing", r) + "\nAna\n", encoding="utf-8")
    sign("a.md", *signature.values(), root=r)
    assert ids() == [] and b.read_text(encoding="utf-8") == good, (lang, check(b, r))
    general = [((f"subject: {sample['subject']}", "subject:"), "subject"), (("subject: ", "subject: Re: "), "fake_reply"), (("company: New", "company: Old"), "already_written"), (("company: New", "company: Enough"), "do_not_contact"), (("company: New", "company: Unknown"), "not_listed"), (("a@b.pe", "a@b.pe, c@d.pe"), "one_address"), (("S/ 290", "S/ 99"), "amounts"), (("XX", "Hi [name]."), "blanks"), (("XX", "Hi, \u00abJuan\u00bb."), "quotes"), (("XX", "40 %."), "percentages"), (("XX", "word " * 130), "too_long"), (("XX", "20512345671."), "tax_id"), (("/in/ana/", "/in/other/"), "signature_missing")]
    for replacement, ident in [*general, *((("XX", text), ident) for text, ident in sample["faults"])]:
        b.write_text(good.replace(*replacement), encoding="utf-8")
        assert ident in ids(), (lang, replacement, check(b, r))
    b.write_text("---\ntype: email\nto: x\n---\nS/ 1 890, S/ 2,230.20.", encoding="utf-8")
    assert ids() == [], check(b, r)
    for text, sources, fine in (("S/ 99", "web", False), ("S/ 1,250.", "S/ 1 250", True), ("90 %", "2026", False), ("6 %.", "2026, 6 %", True)):
        b.write_text(f"---\ntype: email\nto: x\nsources: {sources}\n---\n{text}", encoding="utf-8")
        assert (ids() == []) == fine, (text, check(b, r))
    # The example of each language goes in where there is nothing, passes its own checks and leaves without taking what is yours.
    n = r / "new"
    n.mkdir()
    choose_language(lang, n)
    assert language.chosen(n) == lang and not init(n) and not introduced(n)
    g = n / "company/business.md"
    empty = g.read_text(encoding="utf-8")
    g.write_text("".join(x for x in empty.splitlines(True) if not x.startswith(tr("templates.toFill", n))), encoding="utf-8")
    assert introduced(n), "what the file explains is not something to fill in"
    g.write_text(empty, encoding="utf-8")
    example(n, today)
    assert introduced(n) and base.read("customers", n) and base.read("tasks", n) and goal(n) and language.chosen(n) == lang
    for p in (n / "drafts").glob("*.md"):
        assert check(p, n) == [], (p.name, check(p, n))
    base.must_fail(lambda: example(n, today))
    mine = base.add("customers", {"company": "Mine"}, n, today)
    (n / "sales/profiles/mine.md").write_text("Mine", encoding="utf-8")
    remove_example(n, today)
    assert [x["id"] for x in base.read("customers", n)] == [mine] and not base.read("tasks", n) and not introduced(n) and language.chosen(n) == lang
    assert [p.name for p in (n / "sales/profiles").iterdir()] == ["mine.md"] and not list((n / "drafts").glob("*.md"))
    base.remove("customers", mine, n)
    example(n, today)  # it can be brought back
    assert next(x for x in base.read("tasks", n) if x["depends_on"])["depends_on"] == "1"


def test() -> None:
    import tempfile
    with tempfile.TemporaryDirectory() as d:
        r = Path(d)
        for c in ("sales", "finance", "growth", "product", "drafts", "company"):
            (r / c).mkdir()

        base.test(r)  # leaves cash with a contribution of 1000 in November and two expenses
        backup.test(r)
        private.test(r)
        search.test(r / "search")
        migrate.test(r / "migrate")
        today = date(2026, 12, 29)
        for lang in language.languages():
            test_language(lang, r / lang, today)
        (r / "company/company.json").write_text(json.dumps({"name": "The Test", "currency": "S/", "prices": [290]}), encoding="utf-8")
        for x in ({"company": "New", "stage": "to_contact"}, {"company": "Old", "stage": "contacted", "last_contact": "2026-12-01", "next_step": "call", "next_date": "2026-12-20"}, {"company": "Enough", "stage": "do_not_contact", "next_date": "2026-01-01"}):
            base.add("customers", x, r)
        customer = lambda n: next(x for x in base.read("customers", r) if x["company"] == n)  # noqa: E731
        t = status(r, date(2026, 12, 27))
        assert "Old, call (7 days late)" in t and "Enough," not in t and "Balance S/ 850.00" in t and "Enough for 8.5 months" in t, t
        # The owner's list: one order for the app and for the agents, and each thing once.
        a = r / "agenda"
        (a / "drafts").mkdir(parents=True)
        for x in ({"company": "Cold", "stage": "to_contact", "next_step": "Write", "next_date": "2026-12-27"}, {"company": "Hot", "stage": "demo", "priority": "high", "next_step": "Send how it went", "next_date": "2026-12-28"}, {"company": "Warm", "stage": "talking", "next_step": "Call", "next_date": "2026-12-26"}, {"company": "Far", "stage": "talking", "next_step": "Call", "next_date": "2027-02-01"}, {"company": "Gone", "stage": "lost", "lost_reason": "Price", "next_step": "x", "next_date": "2026-12-20"}):
            base.add("customers", x, a, date(2026, 12, 27))
        for x in ({"title": "Ask Ben", "assignee": "owner", "start": "2026-12-28", "due": "2026-12-28"}, {"title": "Pay", "assignee": "owner", "start": "2026-12-27", "due": "2026-12-27"}, {"title": "Call Warm", "assignee": "owner", "start": "2026-12-26", "due": "2026-12-26"}, {"title": "Later", "assignee": "owner", "start": "2026-12-27", "due": "2026-12-27", "depends_on": "1"}, {"title": "Research", "assignee": "sales", "start": "2026-12-28", "due": "2026-12-28"}):
            base.add("tasks", x, a, date(2026, 12, 27))
        for n, (name, subject) in enumerate((("old.md", "First try"), ("new.md", "How it went"))):
            (a / "drafts" / name).write_text(f"---\ntype: message\ncompany: hot\nto: Ana\nsubject: {subject}\n---\nHi.", encoding="utf-8")
            os.utime(a / "drafts" / name, (1798000000 + n, 1798000000 + n))
        got = agenda(a, date(2026, 12, 27))
        assert [(x["title"], x["now"], x["file"]) for x in got] == [("Send how it went", True, "new.md"), ("Call Warm", True, ""), ("Pay", True, ""), ("First try", True, "old.md"), ("Ask Ben", False, "")], got
        # A post waits for its day: it does not go before what is due sooner.
        post = base.add("content", {"hook": "A post", "date": "2027-01-11"}, a, date(2026, 12, 27))
        (a / "drafts/post.md").write_text(f"---\ntype: post\npiece: {post}\n---\nHi.", encoding="utf-8")
        assert [x["title"] for x in agenda(a, date(2026, 12, 27))][-2:] == ["Ask Ben", "A post"]
        t = status(a, date(2026, 12, 27))
        assert "1. Hot: Send how it went, for 2026-12-28. The draft is ready: new.md" in t and "old.md: message, to Ana, hot, “First try”" in t and "Replaced: new.md is newer" in t and "Starts on 2026-12-28: 5. Research (sales)" in t, t
        base.change("tasks", "2", {"status": "done", "result": "Paid by transfer"}, a, date(2026, 12, 27))
        assert "owner finished “Pay”: Paid by transfer" in status(a, date(2026, 12, 27))
        assert [x["title"] for x in agenda(a, date(2026, 12, 27))].count("Pay") == 0
        # Two days after going out, the owner is asked how it went, last of today's; not before, not after two weeks, not twice.
        out = base.add("content", {"hook": "Out", "status": "published", "published_on": "2026-12-25"}, a, date(2026, 12, 27))
        asked = lambda d: [x["title"] for x in agenda(a, d) if x["kind"] == "piece"]  # noqa: E731
        assert [asked(date(2026, 12, n)) for n in (26, 27)] == [[], ["Out"]] and asked(date(2027, 1, 9)) == []
        assert "Tell how “Out” went" in status(a, date(2026, 12, 27))
        base.change("content", out, {"result": "40 views"}, a, date(2026, 12, 27))
        assert asked(date(2026, 12, 27)) == []
        # A first email waits for its customer's day too, and goes out when it comes.
        (a / "drafts/cold.md").write_text("---\ntype: cold_email\ncompany: Cold\nto: a@cold.example\nsubject: A question\n---\nHi.", encoding="utf-8")
        for day, now in (("2026-12-27", True), ("2026-12-29", False), ("2027-01-08", False)):
            base.change("customers", "1", {"next_date": day}, a, date(2026, 12, 27))
            assert [(x["date"], x["now"]) for x in agenda(a, date(2026, 12, 27)) if x["company"] == "Cold"] == [(day, now)]
        (a / "drafts/cold.md").unlink()
        # The start day: what was earlier moves, and what is written afterwards cannot go back.
        day, early = "2027-01-04", date(2026, 12, 27)
        (a / "company").mkdir()
        second = base.add("content", {"hook": "Early one", "date": "2026-12-28"}, a, early)
        third = base.add("content", {"hook": "Early two", "date": "2026-12-29"}, a, early)
        base.add("bills", {"item": "Rent", "due": "2026-12-30", "amount": "10"}, a, early)
        (a / "drafts/post.md").write_text(f"---\ntype: post\npiece: {second}\nto: LinkedIn, your profile (el 30-12-2026, after asking Ana)\n---\nHi.", encoding="utf-8")
        assert [x["id"] for x in check(a / "drafts/post.md", a)] == ["date"]
        said = start_on(day, a, early)
        assert "2 posts" in said and "1 drafts with an old day" in said and "Rent, 2026-12-30" in said, said
        assert check(a / "drafts/post.md", a) == [] and "(after asking Ana)" in (a / "drafts/post.md").read_text(encoding="utf-8")
        dates = {x["id"]: x["date"] for x in base.read("content", a)}
        assert (dates[second], dates[third]) == ("2027-01-04", "2027-01-05"), dates
        open_ones = lambda: [x for x in base.read("tasks", a) if x["status"] != "done" and not x["about"].startswith("bills:")]  # noqa: E731
        assert all(x["start"] >= day and x["due"] >= x["start"] for x in open_ones()), open_ones()
        assert next(x for x in base.read("tasks", a) if x["about"].startswith("bills:"))["due"] == "2026-12-30"
        base.change("tasks", "1", {"status": "done"}, a, early)  # finishing one early does not pull the next one before the day
        base.add("tasks", {"title": "New", "assignee": "sales"}, a, early)
        base.change("customers", "2", {"next_date": "2026-12-28"}, a, early)
        assert all(x["start"] >= day for x in open_ones()) and all(not x["next_date"] or x["next_date"] >= day for x in base.read("customers", a))
        late = agenda(a, early)
        assert [x["title"] for x in late if x["now"] or x["date"] < day] == [tr("reminders.bills.title", a, item="Rent")], late
        assert "everything starts on 2027-01-04" in status(a, early) and "everything starts" not in status(a, date(2027, 1, 4))
        base.must_fail(lambda: start_on("2026-01-01", a, early), lambda: start_on("soon", a, early))
        start_on("none", a, early)
        assert base.start_day(a) == ""
        b = r / "drafts/a.md"
        good = "---\ntype: email\ncompany: New\nto: a@b.pe\nsubject: The invoices\n---\nHi. The plan costs S/ 290."
        b.write_text(good, encoding="utf-8")
        assert everything(r)["drafts"][0]["warnings"] == []
        sent("a.md", r, date(2026, 12, 27))
        n = customer("New")
        assert (n["stage"], n["last_contact"], n["next_date"]) == ("contacted", "2026-12-27", "2027-01-01") and not b.exists(), n
        assert [x["type"] for x in base.read("activity", r)] == ["stage", "email"]
        restore("a.md", r)
        assert b.exists() and customer("New")["stage"] == "to_contact" and not customer("New")["next_date"] and not base.read("activity", r)
        move("a.md", "drafts", "drafts/discarded", r)
        restore("a.md", r)
        sent("a.md", r, date(2026, 12, 27))
        b.write_text(good, encoding="utf-8")
        move("a.md", "drafts", "drafts/sent", r)
        assert (r / "drafts/sent/a-2.md").exists()
        before = customer("Old")
        base.must_fail(lambda: sent("missing.md", r))
        assert customer("Old") == before
        base.must_fail(lambda: move("../company/goals.md", "drafts", "drafts/sent", r), lambda: calc("__import__('os')"), lambda: calc("2**9"))
        # Publishing a piece marks it in the calendar and counts for the week.
        (r / "company/pace.json").write_text('{"post": 2, "outreach": 3}', encoding="utf-8")
        p = base.add("content", {"hook": "A fact", "date": "2026-12-30"}, r, today)
        assert pace(r, today)[0] == {"what": tr("pace.post", r), "count": 0, "goal": 2, "scheduled": 1} and "missing in the calendar: 2 " in gaps(r, today)[0]
        (r / "drafts/post.md").write_text(f"---\ntype: post\npiece: {p}\n---\nA fact.", encoding="utf-8")
        sent("post.md", r, today)
        assert pace(r, today)[0]["count"] == 1 and base.read("content", r)[0]["published_on"] == "2026-12-29"
        restore("post.md", r)
        assert pace(r, today)[0]["count"] == 0 and base.read("content", r)[0]["status"] == "planned"
        assert calc("(950 - 5*120) / 2") == 175
        g = r / "g.csv"
        g.write_text("text,start,end\na badly made invoice,0,2.1\nready,3,4\nfine,5,7\n", encoding="utf-8")
        assert len(reading(g)) == 2, reading(g)
        # Starting overwrites nothing, and changing the language only changes what nobody has written in.
        n = r / "new"
        n.mkdir()
        assert "company/business.md" in init(n) and not init(n) and not introduced(n) and language.chosen(n) is None
        (n / "company/voice.md").write_text("Mine", encoding="utf-8")
        for lang in language.languages():
            choose_language(lang, n)
            assert language.chosen(n) == lang and company(n)["name"] == tr("org.myCompany", n) and (n / "company/voice.md").read_text(encoding="utf-8") == "Mine"
            assert (n / "company/business.md").read_text(encoding="utf-8") == (language.templates("empty", lang) / "company/business.md").read_text(encoding="utf-8")
        base.must_fail(lambda: choose_language("xx", n), lambda: example(r, today))
    print("All good.")


def main(command: str, rest: list[str]) -> int:
    if command != "test":
        migrate.run_if_needed()  # an installation from before 0.3.0 has the old names: it is brought up to date first
    if command == "status":
        print(status())
    elif command in ("check", "reading") and rest:
        found = [x["text"] for x in check(Path(rest[0]))] if command == "check" else reading(Path(rest[0]))
        print("\n".join(f"- {x}" for x in found) or tr("org.passes"))
        if command == "check" and (older := [x["file"] for x in drafts() if x.get("newer") == Path(rest[0]).name]):
            print(f"There is already another draft for this customer: {', '.join(older)}. If this one replaces it, tell the owner to discard it; next time, change the one that exists.")
        return int(bool(found))
    elif command == "test":
        test()
    elif command == "init":
        print("\n".join(tr("org.created", path=x) for x in init()) or tr("org.nothingMissing"))
    elif command == "language" and rest:
        choose_language(rest[0])
        print(tr("org.languageSet"))
    elif command == "start_on" and rest:
        print(start_on(rest[0]))
    elif command == "example":
        off = rest == ["remove"]
        (remove_example if off else example)()
        print(tr("org.exampleRemoved" if off else "org.exampleReady"))
    elif command == "all":
        print(json.dumps(everything(), ensure_ascii=False))
    elif command == "learned":
        print(json.dumps(base.learned(), ensure_ascii=False))
    elif command == "save":
        backup.save(" ".join(rest) or "Changes")
    elif command == "rebuild":
        backup.rebuild()
    elif command == "search" and rest:
        found = {k: v for k, v in base.options(rest[1:]).items() if k in ("in", "names")}
        print(search.search(rest[0], found.get("in", ""), found.get("names", "")))
    elif command in ("list", "add", "set", "remove", "csv", "export"):
        base.main(command, rest)
    elif command == "calc" and rest:
        print(calc(" ".join(rest)))
    elif command in ("sent", "discard", "restore", "sign") and rest:
        {"sent": sent, "discard": discard, "restore": restore, "sign": sign}[command](*rest)
    else:
        print(__doc__)
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    first, *others = sys.argv[1:] or ["help"]
    try:
        sys.exit(main(first, others))
    except (ValueError, SyntaxError, ZeroDivisionError, TypeError) as e:
        sys.exit(str(e))
