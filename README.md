<p align="center">
  <img src="docs/images/cover.webp" alt="MNM Org: your company, with a team of agents" width="100%">
</p>

<p align="center">
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/version-0.3.0-D92D20" alt="Version 0.3.0"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111113" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Windows%20%7C%20macOS%20%7C%20Linux-6B6B73" alt="Windows, macOS and Linux">
  <a href="docs/GUIDE.md#which-program-they-run-on"><img src="https://img.shields.io/badge/Claude%20Code%20%7C%20Codex%20%7C%20OpenCode%20%7C%20Grok-6B6B73" alt="Works with Claude Code, Codex, OpenCode and Grok"></a>
</p>

<p align="center">
  <a href="#install">Install</a> &nbsp;|&nbsp;
  <a href="#the-team">The team</a> &nbsp;|&nbsp;
  <a href="docs/GUIDE.md">Guide</a> &nbsp;|&nbsp;
  <a href="CHANGELOG.md">Changes</a> &nbsp;|&nbsp;
  <a href="README.es.md">Español</a>
</p>

**MNM Org is an app that runs on your computer and gives your company a team of agents.** They look for customers, write emails and posts, keep the cash book and put the week's plan together. You read, correct and decide what goes out.

It is made for people who run a company mostly alone and already pay for Claude or ChatGPT. It uses that same plan, with no API keys and no other subscription.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/today-dark.webp">
  <img src="docs/images/today-light.webp" alt="The Today screen, with the team, what there is to review and the week's pace">
</picture>
</p>

<sub>All the screenshots are of Low Cloud Coffee, a made-up company that comes included.</sub>

## Install

You need:

- [Claude Code](https://code.claude.com/docs/en/setup), signed in, with a paid plan (Pro or Max). Codex, OpenCode and Grok Build work too: [which one to choose](docs/GUIDE.md#which-program-they-run-on)
- [Node.js 22](https://nodejs.org) or newer
- [Python 3.10](https://www.python.org/downloads/) or newer
- [Git](https://git-scm.com)

**1. Download the project**

```sh
git clone https://github.com/AaronCoorahua/mnm-org.git
cd mnm-org
```

**2. Open it**

| Windows | macOS and Linux |
|---|---|
| Double-click `start.cmd` | `./start.sh` |

The first time it installs what is missing and takes a couple of minutes. After that it opens in seconds, at `http://127.0.0.1:4100`.

**3. Choose the language and tell it about your company**

Today first asks which language you work in, English or Spanish. You change it whenever you like, at the bottom left.

Then click **Tell them** and say what you sell, to whom, what it costs and what you want to achieve. With that, the whole team works for your company: the commands are the same for everyone, but they read what you told them before starting.

If you would rather look first, click **Look around with made-up data** and remove it whenever you like.

**4. Link your project, if you sell software or a website**

In Team, Project, choose its folder. The agents read it to know how it is used, and do not change it. It is easier if the two folders are together: [how to arrange them](docs/GUIDE.md#linking-your-project).

<details>
<summary>Updating to a new version</summary>

<br>

```sh
git pull
```

Close the app and open it again: it gets itself ready. If you come from 0.2.0 or earlier, your folders and tables move to English names and the originals are kept in `.before-0.3.0/`. If git says there are conflicts, see [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).

</details>

<details>
<summary>Dictating instead of typing (optional)</summary>

<br>

Copy `.env.example` as `.env` and add a [Groq key](https://console.groq.com/keys). What you dictate travels to Groq and to your browser's speech recognition.

</details>

## The team

| | Agent | What it does | Try it with |
|:-:|---|---|---|
| <img src="app/public/agents/coordinator.webp" width="48" alt=""> | **Coordination** | You say what you want to achieve and it hands it out, with dates | `/plan eight orders a month by March` |
| <img src="app/public/agents/sales.webp" width="48" alt=""> | **Sales** | Finds customers, prepares messages and meetings | `/prospect 5` |
| <img src="app/public/agents/growth.webp" width="48" alt=""> | **Growth** | Posts, news and competitors | `/calendar` |
| <img src="app/public/agents/video.webp" width="48" alt=""> | **Video** | From an idea to a short video | `/video how a batch is roasted` |
| <img src="app/public/agents/finance.webp" width="48" alt=""> | **Finance** | The cash book, the bills and the prices | `/finance I paid Google 60 today` |
| <img src="app/public/agents/operations.webp" width="48" alt=""> | **Operations** | Answers your customers and gets the new ones started | `/support` and the message |
| <img src="app/public/agents/product.webp" width="48" alt=""> | **Product** | Sorts what people ask you for and says what is worth it | `/product Saturday deliveries` |

They hand work to each other: when a customer agrees to try, Operations gets the task on its own. Which model each one works with is chosen in its profile. The [commands](docs/GUIDE.md#the-commands) are the same with any program.

## What a day looks like

**You read what they prepared.** You copy the text, send it yourself and click “I sent it”. The customer is brought up to date.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/draft-dark.webp">
  <img src="docs/images/draft-light.webp" alt="An email to review, with the buttons Copy text, I sent it, Edit and Ask for changes">
</picture>
</p>

**You see where each customer stands** and what is next, with a date.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/customers-dark.webp">
  <img src="docs/images/customers-light.webp" alt="The customers table, with stage, next step and date">
</picture>
</p>

**You move the plan.** Drag a task to “In progress” and its agent starts.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/plan-dark.webp">
  <img src="docs/images/plan-light.webp" alt="The plan as a board, with the team's tasks and yours">
</picture>
</p>

They can also work on their own, on the schedule you choose. It comes turned off and has limits: two jobs at a time, 12 a day and 25 minutes each. If something fails they try again, and if the quota runs out they wait.

**And they learn how you like things.** When you correct a draft or ask for a change, they turn it into a short lesson they remember next time. You see and remove them in each agent's profile, and they stay on your computer.

## What you can expect

- **Nothing goes out by itself.** They do not send, publish or pay. Everything ends up waiting for your review, and you send it.
- **The AI does not do the math.** Balances, dates and goals come from a program that always gives the same answer.
- **If they do not know, they say so.** Every draft goes through a check: a price that is not yours or a figure without a source is marked before you read it.
- **Your data stays on your computer,** in files you can open. It does not enter this repository and has its own history. What an agent reads does travel to the provider you chose, as when you use it normally.

Before adding customer data, read [SECURITY.md](SECURITY.md): it says what is protected and what is not.

## What it does not do yet

- It does not connect to your email, your calendar or your social networks.
- It is for one person on one computer. It has no users or passwords.
- Each job spends from your account. With Claude, you see how much at the bottom left.
- Codex, OpenCode and Grok are new here: they were tested on Windows with a simulated model and still need real use.
- It is a 0.3 version. It has not been tested on macOS yet; on Windows and Linux, it has.

## More

| | |
|---|---|
| [User guide](docs/GUIDE.md) | Every screen, every command and automatic work |
| [If something fails](docs/TROUBLESHOOTING.md) | It does not open, an agent fails, recovering something deleted |
| [How it is built](docs/ARCHITECTURE.md) | The pieces and where everything is |
| [How to help](CONTRIBUTING.md) | Set up your copy, add a command or a language, send a change |

## License

[MIT](LICENSE). Includes skills by [Corey Haines](https://github.com/coreyhaines31/marketingskills), [Anthropic](https://github.com/anthropics/knowledge-work-plugins) and [GreenSock](https://github.com/greensock/gsap-skills), each with [its own license](THIRD-PARTY-SKILLS.md).

MNM Org is an independent project. It is not made or endorsed by Anthropic; Claude is a trademark of Anthropic. It has no relation to OpenAI, OpenCode or xAI either.
