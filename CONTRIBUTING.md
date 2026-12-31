# How to help

Thank you for wanting to improve MNM Org. For something small, send the change directly. For something big, open an issue first, so you do not work on something that may not go in.

Code, comments, rules and documents are in English. What people read in the app comes from `app/locales/`, in every language.

## Set up your copy

```sh
git clone https://github.com/AaronCoorahua/mnm-org.git
cd mnm-org/app
npm ci
npm run dev        # http://127.0.0.1:4100
```

In Today, click “Look around with made-up data” to work with a made-up company. **Do not test with data from real customers.**

## Before sending a change

```sh
npm run check           # types, code rules and tests
node check.mjs --all    # the same, and it also builds the final version
```

It has to end with “All good.” It is the same thing that runs on GitHub, on Windows and on Linux.

- One change per pull request, as small as possible while solving it completely.
- If you touch a rule, a calculation or the data, add its test.
- If it shows on screen, include one screenshot in light and one in dark, and read [scripts/ui/UI.md](scripts/ui/UI.md) first.
- If it changes how the app is used, put it in [docs/GUIDE.md](docs/GUIDE.md) and under “Unreleased” in [CHANGELOG.md](CHANGELOG.md).

Where everything is: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Texts and languages

No text for people is written in the code. In a screen it is `tr("customers.add")`, in the scripts `t("...")`, and the sentence lives in `app/locales/<language>/`:

| File | What it holds |
|---|---|
| `app.json` | What the app shows |
| `cli.json` | What the scripts answer |
| `style.json` | How that language is written in the drafts: the words that sound like a robot, and similar |
| `templates/empty/`, `templates/example/` | What a new company starts with, and the made-up one |

Plurals, dates and numbers use [ICU messages](https://formatjs.github.io/docs/core-concepts/icu-syntax/) through [use-intl](https://next-intl.dev/docs/environments/core-library).

**To add a language:** copy `app/locales/en` with the new language's code, translate the files and add its line to `LOCALES` in `app/lib/i18n.ts`. It shows up in the menu and in the first run. The tests tell you if a sentence or a value inside it is missing.

## If you code with Claude Code

Open this folder and ask for the change in the chat. It asks you before touching `app/` or `scripts/` and before pushing anything. The agents launched by the app cannot do that.

How an agent behaves goes in `.claude/agents/` and `CLAUDE.md`, and serves any company. What only applies to yours goes in `company/`.

Codex, OpenCode and other programs work too: `AGENTS.md` takes them to the same rules.

## If you touch the programs that drive the agents

Each one's permissions are put together in `app/lib/server/confine.ts` and tested in `app/tests/engines.test.ts`. If you change something there, also try it with the real program: that it reads the company, that it does not read `.env` or another folder, and that it does not write in `app/`. To avoid spending, point it to a simulated model with `CODEX_BIN`, `OPENCODE_BIN` or `GROK_BIN`.

## If your copy holds your company's data

Your folders are already in `.gitignore`. So that a customer's name does not slip into a text or the code either, turn on the check, just once:

```sh
git config core.hooksPath .githooks
```

From then on every commit is compared with your customers, your signature and your keys, and if it finds something it does not go through. Add whatever you want to look after in `company/private.txt`, one per line. Videos and audio never go through. It cannot read images: take the screenshots with the made-up data.

## Adding a command

1. Create `.claude/skills/your-command/SKILL.md`. Copy a similar one.
2. Add it to `COMMANDS` in `app/lib/agents.ts`, its label to `commands` in each `app/locales/<language>/app.json`, and its row to the table in `docs/GUIDE.md`.
3. Try it with the example. A command prepares and leaves the result in `drafts/`; it never sends, publishes or pays.

## What will not go in

- Sending, publishing or paying without a person approving it.
- Bulk email, or scraping data from social networks.
- Keeping the company's data outside its computer.

## Releasing a version

Whoever maintains the project changes the number in `app/package.json`, moves “Unreleased” to the new version in `CHANGELOG.md` and pushes the `vX.Y.Z` tag. GitHub publishes the version with those notes.
