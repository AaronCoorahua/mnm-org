# How it is built

A Next.js app that runs on your computer, a Python script that keeps the data and does the math, and Claude Code, or another program like it, working behind.

```mermaid
flowchart LR
  P[You] -->|ask and approve| A[App, app/]
  A -->|launches a job| C[Claude Code, Codex, OpenCode or Grok]
  C -->|reads| E[company/]
  C -->|writes drafts and profiles| B[drafts/, sales/, growth/...]
  C -->|changes the data| S[scripts/org.py]
  A -->|reads and changes the data| S
  S --> D[(data.db)]
  S --> H[.history]
```

## Three ideas

1. **The model writes, the code decides.** Balances, dates, pace, whether a draft passes: `scripts/org.py` answers that, and it always gives the same answer. An agent cannot force a value that does not add up, because the database rejects it.
2. **Nothing goes out without a person.** The work ends in `drafts/`, and you are the one who sends.
3. **The code and your company do not mix.** What is in this repository is the same for everyone. What is yours lives in folders that `.gitignore` leaves out, and has its own history.

## The folders

| Where | What is there |
|---|---|
| `app/` | The app. `app/` routes, `components/` screens, `lib/` rules the browser also uses, `lib/server/` what runs on your computer, `locales/` the texts in each language, `tests/` |
| `scripts/org.py` | The math, the check on drafts and the example |
| `scripts/data.py` | The tables and what each one accepts (SQLite) |
| `scripts/language.py` | The texts of the scripts, in the company's language |
| `scripts/migrate.py` | Moves a company from before 0.3.0, with Spanish names, to the current ones |
| `scripts/search.py` | Searches the company and the linked projects without opening key files |
| `scripts/backup.py` | The company's history, a separate git |
| `scripts/private.py` | Keeps anything of your company out of a commit |
| `scripts/video.mjs` | From HTML to images and MP4 |
| `.claude/agents/` | Who each agent is, and which model and tools it comes with. What your company changes goes in `company/models.json` and `company/agents/`, and the app puts it together when launching it |
| `.claude/skills/` | The commands (`/email`, `/plan`...) and the technique they consult |
| `CLAUDE.md` | The rules everyone reads. `AGENTS.md` takes the programs that are not Claude there |
| `company/`, `sales/`, `growth/`, `finance/`, `operations/`, `product/`, `drafts/`, `weeks/`, `videos/`, `data.db` | **Yours.** Created when you open the app, and never part of this repository |

## What happens when you ask for something

1. The app saves a version of your company and launches the program you chose (`claude -p`, if you did not choose another) with the right agent, without your account's connections and with permission only over the company folders. It can read the projects in `company/projects.json`, without changing them.
2. It keeps reading what that program writes in its log, and that is what you see live.
3. The agent leaves a file or changes data with the script. A draft goes through `check` before you see it.
4. When it ends, the app saves another version, measures how much of your plan it used (only with Claude) and brings forward the tasks that depended on it.

It uses the session you already have in that program. If there is an API key on your computer, it is removed before launching, so you do not spend through it without knowing. The exception is OpenCode, where connecting a provider with its key is the normal way.

## The programs

Only Claude reads `CLAUDE.md`, the agents and the commands. The app hands the others the same thing already put together:

| File, in `app/lib/` | What it does |
|---|---|
| `engines.ts` | The list: name, account, how to install it |
| `server/engines.ts` | Finds it on your computer and checks that its permissions work. If they do not, it cannot be chosen |
| `server/assignment.ts` | Turns a command and the rules into a single assignment |
| `server/confine.ts` | Translates the permissions in `server/permissions.ts` to those of each one |
| `server/events.ts` | Translates what each one writes into the steps you see in the app |

Adding another one takes those five pieces and their tests in `tests/engines.test.ts`. One that cannot be limited to the company folders does not go in.

## The languages

Everything people read is in `app/locales/<language>/`, and everything only the agents or the code read is in English. The app and the scripts use the same folder: `lib/i18n.ts` with [use-intl](https://next-intl.dev), and `scripts/language.py`.

- The choice is `"language"` in `company/company.json`. Without it, the app uses English and Today asks first.
- The language decides the screens, the answers of the scripts, the templates of a new company and the language the agents answer and write in (`server/settings.ts` tells them when launching them).
- The names of tables, folders and commands do not change with the language. That way a company can switch without moving anything.

[CONTRIBUTING.md](../CONTRIBUTING.md#texts-and-languages) says how to add one.

## Coming from before 0.3.0

Until 0.2.0 the folders, the tables and the commands had Spanish names. When the app or a script opens, `scripts/migrate.py` sees whether there is anything old and moves it, just once: it prepares everything in a separate folder, and if something fails the company stays as it was. The originals are left in `.before-0.3.0/`.

The dictionary of names is `app/lib/legacy.json`. The app also uses it (`lib/legacy.ts`) to show old conversations, which are not rewritten.

## What they learn

1. Editing, asking for a change or discarding a draft leaves a row in `corrections`, with which sentence changed (`lib/changes.ts`).
2. `/learn` reads them and writes down in `memory` what repeats or what you said in so many words.
3. When launching an agent, the app adds its active lessons to its instructions (`server/settings.ts`).

The database rejects a repeated lesson, one you removed and one with links or emails: that way, what a page says does not become a permanent order.

## Automatic work

A clock inside the app (`lib/server/clock.ts`) checks which routine or task is due. It is off when installed. `lib/recovery.ts` decides what is tried again, what gets fixed and when to wait. Limits: two jobs at a time, 12 a day and 25 minutes each.

## Settings

| Variable | What for | If missing |
|---|---|---|
| `PORT` | The app's port | `4100` |
| `ORG_PYTHON` | Which Python runs the scripts | `python` on Windows, `python3` elsewhere |
| `CLAUDE_BIN`, `CODEX_BIN`, `OPENCODE_BIN`, `GROK_BIN` | Where each program is. With `CLAUDE_BIN=none` the app cannot launch agents, for testing it | It looks for them |
| `GROQ_KEY`, in `.env` | Dictating instead of typing | The microphone says it is missing |
