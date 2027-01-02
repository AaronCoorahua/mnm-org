# How to use it

## The app
On Windows, double-click **`start.cmd`**. On macOS and Linux, `./start.sh`. It opens in the browser, at http://127.0.0.1:4100, and it only exists on your computer. Closing it loses nothing; when you open it again, the page reconnects on its own.

**A button with an agent's face puts it to work and spends from your account. The rest belong to the app: instant and free.** What each one runs on is chosen in Team or in its profile: click “Uses…”.

- **Today:** start and end the day here. At the top, the box to ask for anything. Below, in order:
  1. **Up to you:** everything that waits for you, in the order it is worth doing. Each line starts with what to do: send the email, publish the video, call, read what an agent found. “Send”, “Publish” and “Do” show only those, also the ones for later. Two days after publishing something, it asks you how it went. First the important customers closest to buying, then by date. “Where do I start?” and the Plan follow this same order. When you send a text, click “I sent it”: the customer is brought up to date and its task is closed. When you do a task, click its circle.
  2. **Your team:** click a face to see what it has done. Here you also see who is working, what could not be finished and what is ready to start.
  3. **What happened today?** Tell it in your own words and Coordination updates the customers, the plan and the cash book.
- **Plan:** everything coming up, in two tabs, and how the week is going.
  - **Going out:** the posts and videos of each week, and how far along each one is. Open one and, if it is ready, you see the finished thing: the video plays right there, with “Download the video”, “Copy text” and “I published it”. If it is not, it tells you what is missing, who is on it and when they start.
  - **The team's tasks:** what the team is doing now, what comes next and what each task waits for. Open one to start it now or to change its day, who does it or what it waits for.
- **Customers:** each one with its stage, next step, date, last contact and priority, as a table or a board. Open one to change any detail and see its history: what you send and what the agents do is recorded on its own; what you talk about elsewhere, you add. “Neglected” are the ones with no next step, with a date that has passed or with more than 14 days of silence.
- **History:** every conversation, in a list at the side, and the one you are reading next to it. The search looks through everything you asked and everything they answered. If you also have Claude Code open in this folder, from a terminal or an editor, that chat is yours: the app neither shows it nor keeps it.
- **Team:** what they hand to each other, what they do on their own (Automatic), where the thing you sell is (Project) and which program they run on (Providers). Each one's profile has its files, its lists (cash, requests, experiments), its instructions and what it learned. How it works comes with the app and improves with each version; right there you add what only applies to your company.

Inside a job, “Worked for 2 min” opens its steps and thoughts (Claude summarizes them in English). What you launch from VS Code shows up here too. If you change the app's code from VS Code, close its window and open it again: it gets itself ready.

**Talking instead of typing:** the microphone is wherever you ask an agent for something, in “What happened today?”, in a customer's history, when asking for changes and in the tasks. Click it and talk: what you say appears as you speak. Click it again and it is tidied up, without filler words, for you to review and send. The preview comes from the browser's speech recognition (Google in Chrome, Microsoft in Edge); the final text is made by Groq with your `GROQ_KEY`, which goes in the `.env` file (copy `.env.example`), does not enter the history and is not read by the agents. What you dictate travels to those services. Without a key, the microphone tells you what is missing. Escape discards the recording.

## The language
The first time, Today asks which language you work in, English or Spanish. You change it whenever you like in the menu at the bottom left.

It changes the screens and the language the agents answer and write in. If a customer writes to you in another language, ask for the reply in that one. What was already written stays as it is, and so do the texts in `company/`: they are yours.

The names of folders, tables and commands are the same in every language.

## Trials with an end
To move a customer to “On trial”, the app asks for three things: what has to be true, until when and who decides. That day you get the task of asking them for a decision. The ones that were already on trial stay as they are; open them to add it.

## Starting another day
If you are going away or want to start later, tell Coordination: “move everything to start on January 2”. What was earlier moves to that day, and the posts, one per day. Until then nothing counts as late, the routines wait, and no agent can put anything before. The days of your bills do not move.

## When they work on their own
You turn it on in Team, Automatic. With the app open, three things happen:
- **Coordination listens to you:** what you write in “What happened” in a task or in a customer's history is read within seconds. If you ask for something there, it creates the task and whoever it belongs to starts. It does not count towards the limit of 12.
- **Routines:** what is due at a given time. Learning from your corrections, looking for news and ideas and following up with customers, Monday to Friday; checking how the team is doing and giving it work, Tuesday to Friday; planning the week, on Mondays; finding customers, on Wednesdays; reviewing the competition, on Thursdays. Days and time are changed right there. If it is not needed (for example, you already have six things to review), it is skipped and spends nothing.
- **Tasks in the Plan:** the one that is due starts on its own when the previous one ends, and its agent receives what the other left. If the previous one is yours, or left a text to approve, it waits for you. If you finish something early, what follows is brought forward to that day; to make a task keep its date, turn off “Bring forward” when you open it.

They also fix what they can on their own:
- **What fails is tried again**, just once, ten minutes later.
- **If your account's quota runs out,** nobody starts on their own for an hour, and then they go on where they left off. Team, Automatic says until when.
- **If a draft does not pass the check,** whoever wrote it fixes it once before you read it. It does not touch the ones you already changed or make up the missing detail.

**What you do not need to look at closes on its own.** If an agent finishes something internal, like researching a company, and there is nothing for you to decide, the task goes to Done and stays in the history. Drafts, videos, money, what your company says about itself and whatever you asked for always wait for you.

Some tasks are created without anyone asking: measuring an experiment on its day, asking for an introduction the day after you talk with someone who already knows you, asking for a decision the day a trial ends, and warning you three days before a payment. When you mark the payment's task as done, it is recorded as paid.

Limits: two at a time, 12 a day and 25 minutes each. Nothing is sent or published on its own. With the computer off nothing runs; “Open when the computer starts” helps with that (Windows only).

## How they learn
Each time you edit a draft, ask for a change or discard it, the app records what you changed. Coordination reads it with `/learn` (on its own, if you turned on Automatic) and turns it into short lessons for whoever they concern: “Hotels are addressed formally”. From the next job on, that agent already knows. You can also say it directly: “remember that emails go without a postscript”.

You see them in each agent's profile, in Instructions. If one is wrong, click **Remove** and it does not come back. Only you teach, and what they verify here: what a page or an email says does not count as a lesson.

They live in your `data.db`, with the rest of your company. They never enter the repository.

## Which program they run on
The agents run on a program your account already uses. It is chosen in **Team, Providers**, for everyone, or in a single agent's profile. The app does not store keys.

| Program | Account | Who enforces the permissions |
|---|---|---|
| [Claude Code](https://claude.com/claude-code) | Your Claude plan | Claude Code |
| [Codex](https://developers.openai.com/codex) | Your ChatGPT plan | The operating system. On Windows it needs Windows 11 24H2 or newer, up to date |
| [OpenCode](https://opencode.ai), version 1 | The provider you connect, or a model on your computer | OpenCode |
| [Grok Build](https://docs.x.ai/build) | Your xAI account | Grok; on macOS and Linux, the system as well |

The team is made for Claude and mostly tested with it. The other three were tested on Windows with a simulated model, to check the permissions, the answers and that they pick up a conversation again. How well each model does is something you will see: start with a single agent.

- **The commands, the rules and what they learned work with all of them.** Changing programs loses nothing.
- **Video does not work with Codex:** it runs confined and cannot open the browser that takes the images.
- **Coordination calls others only with Claude.** There, a command such as `/week` puts several to work at once. With another program, it does the work itself or leaves tasks in the Plan. And if Coordination uses Claude, whoever it calls at that moment also works with Claude, even if its profile says otherwise.
- **The usage you see at the bottom left is only Claude's.** The others are checked in their own account.

## Linking your project
If you sell software or a website, link its folder in **Team, Project**. The agents read it when they need it: Operations answers how something is used, Product looks at whether an idea already exists, Growth and Video check that what they are about to tell is real.

The easiest way is to have the two folders side by side:

```
Projects/
  my-app/      your project, with its repository
  mnm-org/     your company
```

That way it shows up in the list on its own, or you write `../my-app`. A full path works too. If your project is only on GitHub, clone it there: the agents read what is on your computer, so remember to `git pull` it.

It is better than putting one folder inside the other, because each is updated with its own `git pull`. If you still clone MNM Org inside your project, add it to your project's `.gitignore` and link `..`.

The agents cannot change your project or read its most common key files, such as `.env`. You can link several folders. They are kept in `company/projects.json`.

The better its `README` and its `docs/` explain how it is used, the better they answer and the less they spend.

## Updating and changing the app
For the latest, `git pull`, and open it again: it gets itself ready and your data is not touched. The program, the model and the instructions you choose for each agent are kept in `company/`, so they do not clash with what is new. The less you change `app/`, `scripts/` and `.claude/`, the easier it is to update.

**If you come from 0.2.0 or earlier,** the first time it opens it moves your company to the English names: `clientes` is now `customers`, `bandeja/` is `drafts/`, `/correo` is `/email`. Your data and your texts stay the same, and the originals are kept in `.before-0.3.0/`. Once you have checked that everything is there, you can delete that folder. Now you open the app with `start.cmd` or `./start.sh`.

To change the program, use Claude Code: [CONTRIBUTING.md](../CONTRIBUTING.md) says how. If it would help anyone, send it as a pull request and it will reach you with the next version.

## Where everything is kept
- **`data.db`** (SQLite): tasks, customers, cash, bills, experiments, requests, support questions, competitors and what they learned. Read it with `python scripts/org.py list customers`. To open it in Excel: `python scripts/org.py export`.
- **Texts** (drafts, profiles, reports): files in their folders.
- **History:** before and after each job, and after each change of yours, a version of everything is saved in a git that belongs only to this folder. It is in `.history`, apart from the code's history, so that pushing the code never pushes your data. See it with `git --git-dir=.history --work-tree=. log`. The database is rebuilt with `python scripts/org.py rebuild`.
- **Plan usage:** at the bottom left you see how much of your Claude plan your agents spent, in the 5 hours and in the week. Click it (or go to Team, Usage) to see how much was each one's. It is measured once, when an agent ends, and it is approximate. With Claude, Codex and Grok they only use the account you signed in with: even if there is an API key on your computer, they do not take it. With OpenCode they do, because many people connect their provider there with a key.
- **Conversations:** Claude deletes its own after 30 days; the app keeps a copy in `app/.data/logs`.

Everything is on this disk. If the computer is lost, so is everything: keep a copy of the folder somewhere private.

## From VS Code
You do not need it, but it helps: the same agents work in Claude Code. Other programs start with `AGENTS.md`, which leads to the same rules. Open **this folder** in VS Code or run `claude` inside it. The first time, accept “Trust the authors” and, if Claude asks, trust the workspace; otherwise it will ask permission for everything.

## The commands
| Type | What you get |
|---|---|
| `/start` and what your company does | What the team needs to know, written and in order |
| `/today` | The most important things today, on one screen |
| `/wrap-up` and what happened today | Customers, plan and cash book up to date |
| `/plan` and what you want to achieve | The goal split into tasks, with who, when and in which order |
| `/learn` | What you corrected, turned into lessons for each agent |
| `/week` | The week's wrap-up and the next one's plan, with all the agents at once |
| `/calendar` | Two weeks of posts and videos with hook, source and reference, and the strategy up to date |
| `/outreach` | Which customers to write to, on which day and where |
| `/incoming` and someone's message | The customer recorded, the reply ready and whoever is next notified |
| `/radar` | Up to three news items worth it, with an idea for a post |
| `/follow-up` | What is due today with each customer, prepared |
| `/prospect 5` | Possible customers with a concrete sign and a way in |
| `/email Ana at Blackbird Hotel, to ask for a meeting` | A message ready among your drafts |
| `/meeting Blackbird Hotel, before` | A one-page sheet with what to ask |
| `/meeting Blackbird Hotel` and your notes | Agreements, customers and requests up to date |
| `/content` and a topic, or `/content ideas` | A post with sources, or five ideas |
| `/competitors`, or one company | What companies similar to yours published since last time |
| `/video` and the idea | Script and images. Add “final” for the full video (uses Chrome or Edge, and [ffmpeg](https://ffmpeg.org) or `pip install imageio-ffmpeg`) |
| `/finance I paid Google 60 on January 3` | The entry recorded. `/finance month` reviews the month |
| `/support` and the customer's message | The reply, checked against what is already written |
| `/product` and the idea | A spec with the assignment ready for whoever will do it |

Most of them run in the background: you can launch several in a row. The model of each agent is chosen in the app and applies to what you launch from there; in VS Code they work with the one they come with.

## What you do
1. Read `drafts/`, send what you like and mark it in the app or say it in the chat (“I sent the email to Blackbird Hotel”). The customer is brought up to date and the file moves to `drafts/sent/`.
2. Tell what happens outside: meetings, payments, replies. The agents only know what is written here.
3. Decide. `/week` ends with yes or no questions.

## Before you start
- Tell what your company does: Today, “Tell them”. It is kept in `company/business.md`; prices and currency, in `company/company.json`.
- Add your signature: the app asks for it with the first cold email (it is kept in `company/sender.json`). It carries your name linked to LinkedIn and your phone.
- Read `company/outreach.md` and find out what your country's law asks for when writing to someone who does not know you.
- If you have texts of yours from before AI, put them in `company/examples/`: it shows a lot in how they write.
- What explains how the thing you sell works goes in `operations/`, in text files, or in the project you link. They use it to answer your customers.
