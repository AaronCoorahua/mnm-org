# Changelog

What changes in each version. The format is [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the numbers follow [SemVer](https://semver.org): while they start with 0, a middle version (0.2, 0.3) may bring changes that make you adjust something.

## [Unreleased]

## [0.6.0] - 2027-01-02

### Changed
- **One thing opens one way.** Wherever you tap a post or a video, you see the finished thing: the video plays right there, and you download it, copy its text and mark it as published. If it is not ready, it says what is missing, who is on it and when they start. Before, the calendar opened the team's own notes, with fields and file paths.
- **Today says what to do.** Each line starts with the action: send the email to someone, publish the video, call, read what an agent found. “Send”, “Publish” and “Do” show only those. The order is the same one as always. The team's faces are now below, and the week's pace is only in the Plan.
- **The Plan has two tabs:** “Going out” and “The team's tasks”. The board, where tasks were dragged, and the calendar of bars are gone: open a task to start it or change its dates.
- A task opens to be read. Its fields come out when you tap “Change”.
- Two days after publishing something, Today asks you how it went. Growth plans the next ones with that.
- The menu shows its names on smaller screens too.

### Fixed
- A video showed as ready to publish when only its text existed. Now it says that the video is missing, or the text.
- Asking for changes to a video went to Growth. Now you choose the video or its text, and it goes to whoever makes it.
- Agents no longer hand you console commands. If something needs your yes, they ask, and do it when you answer in that same chat.

## [0.5.1] - 2027-01-02

### Fixed
- If you had Claude Code open in this folder, from an editor or a terminal, that chat showed up in the history as if it were Coordination's, and the app kept a copy. Now the history has only what was asked from the app, and the copies it had made are removed. Your chat stays in Claude Code.

## [0.5.0] - 2027-01-01

### Added
- **Introductions come before cold emails.** The week's pace counts the ones you ask for. The day after a call or a meeting with someone who already knows you, you get the task of asking them, once per customer. If your company already existed, add `"introductions": 2` to `company/pace.json` to see it in the pace.
- **Trials have an end.** To start one, the app asks what has to be true, until which day and who decides, and that day you get the task of asking for the decision. Trials already running are not touched.
- **Less to approve.** What an agent finishes inside the company, with nothing for you to decide, closes on its own and stays in the history. Drafts, videos, money, what your company says about itself and whatever you asked for still wait for you.
- **The history is a list at the side.** You go from one conversation to another without going back, and the search looks through everything that was asked and answered, not only the latest.

### Changed
- When the week is behind, Coordination looks for the cause before asking for more posts or emails.

### Fixed
- In long conversations, the history showed as yours a text that starts with “This session is being continued from a previous conversation”. It is a summary Claude writes for itself.
- A first email to a customer waits for its day in the owner's list. It came out as due today even when its date was days later.

## [0.4.0] - 2027-01-01

### Added
- **History is in the main menu.** It was a tab inside Team.
- The Plan shows your customers' next steps next to your tasks, and what each agent left for you to review.
- **A start day.** Tell Coordination “move everything to start on January 2” and it is kept: what was earlier moves, the routines wait and nothing written later can fall before. Until now it moved the dates one by one and they could go back.
- If there are two drafts for the same customer, the app says which one is newer, and the agents change the one that exists instead of writing another.

### Changed
- **One list of what is up to you, in one order.** Today, the Plan and “Where do I start?” each had their own, and could tell you to start with different things. Now `scripts/org.py` makes the list and the three use it. On Today, “To review” and “Up to you” are one section.
- Coordination now reads your tasks of the next days, who each draft is for and what happened in the last three days.
- “What to do”, in a task of yours, is shown as text to read. Click Edit to change it.

### Fixed
- Drafts of posts kept their old day written inside when the calendar changed. The check now asks for it to be taken out.
- Clicking something to review on Today, or something already sent, opened nothing.
- In Spanish, some dates read oddly: “Hasta el mañana” instead of “Mañana”.

## [0.3.1] - 2027-01-01

### Fixed
- After updating from an earlier version, the app did not open: it said `Can't resolve 'use-intl/core'`. `start.cmd` and `start.sh` now install the new libraries on their own. If it happened to you, run `git pull` and open the app again.

## [0.3.0] - 2027-01-01

### Added
- **English and Spanish.** The first time, Today asks which language you work in, and you change it whenever you like at the bottom left. The screens, the answers of the scripts, a new company's templates and the language your agents write in all follow it.
- Adding another language is copying the `app/locales/en` folder and translating it. The tests tell you if a sentence is missing.

### Changed
- **Everything has an English name now:** folders, tables, commands, rules, code and documents. `/correo` is `/email`, `bandeja/` is `drafts/`, `datos.db` is `data.db`. The [guide](docs/GUIDE.md#the-commands) has the full list of commands.
- **If you come from 0.2.0 or earlier, your company is moved on its own** the first time you open the app. Nothing is translated or deleted: only the names change, and the originals are kept in `.before-0.3.0/`. The app stays in Spanish until you change it.
- The app is opened with `start.cmd` on Windows and `./start.sh` on macOS and Linux. If you had a shortcut to `abrir.cmd`, make it again.
- `README.md` is in English and `README.es.md` in Spanish. The guide and the other documents are in English.
- The checks are `npm run check` and `node check.mjs --all`.

### Fixed
- The made-up company can be brought back after removing it.

## [0.2.0] - 2026-12-31

### Added
- **More providers.** The team, or a single agent, can work with Codex (your ChatGPT plan), OpenCode (more than 75 providers, and models on your computer) or Grok Build, besides Claude. It is chosen in Team, Providers. They were tested on Windows with a simulated model: if something fails with your account, tell us in an issue.
- **They learn from you.** What you correct, ask to change or discard becomes short lessons for each agent. You see and remove them in its profile, and they stay in your company.
- **They fix what they can on their own.** With Automatic on, they try again what failed, fix once the draft that did not pass the check and, if the quota runs out, wait and go on.
- Measuring an experiment and paying something that is due now create their own task. When you mark the payment's task as done, it is recorded as paid.
- `AGENTS.md`, so that any program finds the folder's rules.
- `python scripts/org.py buscar`: searches the company and the linked projects without showing key files.
- Team, Project: link the folder of what you sell and the agents read it to know what it does and how it is used. They cannot change it.
- In each agent's profile you can add what only applies to your company. It is added to how it works, which comes with the app.
- Videos and audio stay out of the repository, wherever they are, and the agents can no longer change the shared template in `videos/base`.
- A check for whoever sends changes from a copy with their company inside: a commit with a customer, your signature or a key does not go through. It is turned on with `git config core.hooksPath .githooks`.

### Changed
- In the Claude Code chat you can now ask for changes to the app: it asks before each one and before pushing anything. The agents launched by the app still cannot.
- Each agent's model and instructions are kept in `empresa/` and no longer in the program's files: `git pull` does not clash with them. If in 0.1.0 you changed Coordination's model, choose it again.

### Removed
- The Editor, the agent that changed the app. That way your copy stays the same as the repository and `git pull` brings what is new without conflicts. If it had tasks, they become yours.
- The check that required a cold email to have a sentence for asking not to be written to again.

### Fixed
- `comprobar.mjs --todo` can no longer start routines or tasks if the folder has a company with automatic work turned on.
- If you move or rename the folder, earlier conversations still show their files correctly.

## [0.1.0] - 2026-12-30

First version.

### Included
- Seven agents that prepare the work (Coordination, Sales, Growth, Video, Finance, Operations and Product) and an Editor that changes the app when you ask.
- The app on your computer: Today, Plan (board and calendar), Customers and Team, in light and dark.
- 21 commands, the same in the app and in Claude Code.
- Automatic work with a schedule and limits, off when installed.
- A check on every draft before you see it, and nothing is sent on its own.
- Data in SQLite and text files, with its own history apart from the code.
- A guided first run and a made-up company to try it with.
- Windows, macOS and Linux.

[Unreleased]: https://github.com/AaronCoorahua/mnm-org/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/AaronCoorahua/mnm-org/compare/v0.5.1...v0.6.0
[0.5.1]: https://github.com/AaronCoorahua/mnm-org/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/AaronCoorahua/mnm-org/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/AaronCoorahua/mnm-org/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/AaronCoorahua/mnm-org/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/AaronCoorahua/mnm-org/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/AaronCoorahua/mnm-org/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/AaronCoorahua/mnm-org/releases/tag/v0.1.0
