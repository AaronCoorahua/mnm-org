# If something fails

### It does not open, or says the app is off
Close the app's window and open `start.cmd` again (or `./start.sh`). If it says the port is taken, use another one: `PORT=4200 ./start.sh`, or on Windows `set PORT=4200` and then `start.cmd` in the same window.

### It was left running without a window
On macOS and Linux: `./start.sh stop`. On Windows: open Task Manager and end “Node.js”. If you have other programs with Node open, close them first.

### The agents fail as soon as they start
Open a terminal and type the name of the program they use: `claude`, `codex`, `opencode` or `grok`. If it is not recognized, it needs installing (Team, Providers says how); if it asks you to sign in, use your account. If it says you reached the limit, wait, or give that agent another program in its profile.

### A provider cannot be chosen
Team, Providers says why. Before letting you use one, the app checks that it can be limited to your company's folders:
- **Codex on Windows** needs Windows 11 24H2 or 25H2, with updates installed.
- **OpenCode** has to be version 1.
- **It is installed and it says it is not:** close the app and open it again. If you installed it somewhere unusual, say where: `CODEX_BIN=/path/to/codex ./start.sh`.

### An agent learned something wrong
In its profile, Instructions, click Remove. It will not learn it again.

### An agent keeps asking for permission
With Claude, open `claude` once inside this folder and accept that you trust it.

### “Python is missing”, but it is installed
On Windows, run its installer again and tick “Add to PATH”. If you have several, say which one: `ORG_PYTHON=/path/to/python3`.

### I updated from 0.2.0 or earlier and something is missing
Version 0.3.0 renames your folders and tables to English when it opens. Your files as they were are in `.before-0.3.0/`, inside this folder. If the change could not finish, nothing was moved: the message says which file got in the way, almost always one open in another program. Close it and open the app again.

The app opens in Spanish if you come from a previous version. You change it at the bottom left.

### I lost or damaged something of the company
Every job and every change of yours left a version:

```sh
git --git-dir=.history --work-tree=. log --oneline              # which versions there are
git --git-dir=.history --work-tree=. checkout VERSION -- sales  # brings that folder back
```

The database is in `backup/data.sql`: bring that file back and run `python scripts/org.py rebuild`. The one you had is left next to it, with the date.

### An agent cannot find my project
Look at Team, Project: if the folder moved, it says so there. Remove it and link it again.

### I updated with `git pull` and it says there are conflicts
You changed files of the program (`app/`, `scripts/`, `.claude/` or `CLAUDE.md`). Put them aside, update and bring them back:

```sh
git stash && git pull && git stash pop
```

Not here? [Tell us in an issue](https://github.com/AaronCoorahua/mnm-org/issues/new/choose), without your customers' data.
