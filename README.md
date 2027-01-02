<p align="center">
  <img src="docs/images/cover.webp" alt="MNM Org: your company, with a team of agents" width="100%">
</p>

<p align="center">
  <a href="https://github.com/AaronCoorahua/mnm-org/releases/latest"><img src="https://img.shields.io/github/v/release/AaronCoorahua/mnm-org?label=version&color=D92D20" alt="version"></a>
  <a href="https://github.com/AaronCoorahua/mnm-org/actions/workflows/check.yml"><img src="https://img.shields.io/github/actions/workflow/status/AaronCoorahua/mnm-org/check.yml?branch=main&label=tests" alt="tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111113" alt="MIT"></a>
  <a href="docs/GUIDE.md#which-program-they-run-on"><img src="https://img.shields.io/badge/Claude%20Code%20%7C%20Codex%20%7C%20OpenCode%20%7C%20Grok-6B6B73" alt="Works with Claude Code, Codex, OpenCode and Grok"></a>
</p>

<p align="center">
  <a href="#one-message-from-start-to-finish">How it works</a> &nbsp;|&nbsp;
  <a href="#the-team">The team</a> &nbsp;|&nbsp;
  <a href="#install">Install</a> &nbsp;|&nbsp;
  <a href="docs/GUIDE.md">Guide</a> &nbsp;|&nbsp;
  <a href="README.es.md">Español</a>
</p>

**MNM Org is an app that runs on your computer and gives your company a team of agents.** They look for customers, write emails and posts, keep the cash book and put the week's plan together. You read, correct and decide what goes out.

It is for people who run a company mostly alone and already pay for Claude or ChatGPT. It uses that same plan: no API keys, no other subscription.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/today-dark.webp">
  <img src="docs/images/today-light.webp" alt="The Today screen, with the team, what there is to review and the week's pace">
</picture>
</p>

<sub>The screenshots show Low Cloud Coffee, a made-up company that comes included. The app is in English and Spanish.</sub>

## One message, from start to finish

A hotel writes to you asking about your coffee.

**1. You paste the message** in “Someone wrote to me”. Sales adds the hotel to your customers, writes the reply and leaves it for you to review.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/draft-dark.webp">
  <img src="docs/images/draft-light.webp" alt="An email to review, with the buttons Copy text, I sent it, Edit and Ask for changes">
</picture>
</p>

**2. You read it, copy it and send it yourself.** You click “I sent it” and the customer is brought up to date.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/customers-dark.webp">
  <img src="docs/images/customers-light.webp" alt="The customers table, with stage, next step and date">
</picture>
</p>

**3. The next step finds its owner.** When the hotel agrees to try, you write down until when, what has to be true and who decides, and Operations gets the task of getting it started. When it starts buying, Finance gets its own.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/plan-dark.webp">
  <img src="docs/images/plan-light.webp" alt="The plan as a board, with the team's tasks and yours">
</picture>
</p>

**4. They remember how you like it.** With `/learn`, what you corrected becomes short lessons for next time: “emails to hotels, shorter”. You see every lesson in each agent's profile, and remove the ones you do not want.

## The team

| | Agent | What it does | Ask for it like this |
|:-:|---|---|---|
| <img src="app/public/agents/coordinator.webp" width="48" alt=""> | **Coordination** | Takes what you want to achieve and hands it out, with dates | `/plan eight orders a month by March` |
| <img src="app/public/agents/sales.webp" width="48" alt=""> | **Sales** | Finds customers, prepares messages and meetings | `/prospect 5` |
| <img src="app/public/agents/growth.webp" width="48" alt=""> | **Growth** | Posts, news and competitors | `/calendar` |
| <img src="app/public/agents/video.webp" width="48" alt=""> | **Video** | From an idea to a short video | `/video how a batch is roasted` |
| <img src="app/public/agents/finance.webp" width="48" alt=""> | **Finance** | The cash book, the bills and the prices | `/finance I paid Google 60 today` |
| <img src="app/public/agents/operations.webp" width="48" alt=""> | **Operations** | Answers your customers and gets the new ones started | `/support` and the message |
| <img src="app/public/agents/product.webp" width="48" alt=""> | **Product** | Sorts what people ask you for and says what is worth building | `/product Saturday deliveries` |

You can also just write what you need, or use the buttons in the app. [All the commands](docs/GUIDE.md#the-commands).

**They can work on their own,** on the schedule you choose. It comes turned off, and it has limits: two jobs at a time, 12 a day and 25 minutes each.

## Install

You need four things on your computer:

- [Claude Code](https://code.claude.com/docs/en/setup), signed in, with a paid plan (Pro or Max). Codex, OpenCode and Grok Build work too: [which one to choose](docs/GUIDE.md#which-program-they-run-on)
- [Node.js 22](https://nodejs.org) or newer
- [Python 3.10](https://www.python.org/downloads/) or newer
- [Git](https://git-scm.com)

**1. Download it**

```sh
git clone https://github.com/AaronCoorahua/mnm-org.git
cd mnm-org
```

**2. Open it.** On Windows, double-click `start.cmd`. On macOS and Linux, run `./start.sh`.

The first time it installs what is missing and takes a couple of minutes. After that it opens in seconds, at `http://127.0.0.1:4100`.

**3. Choose your language and tell them about your company.** Click **Tell them** and say what you sell, to whom, what it costs and what you want to achieve. Every agent reads it before starting.

Only want to look? Click **Look around with made-up data** and remove it whenever you like.

**4. Do you sell software or a website?** Link its folder in Team, Project. The agents read it to know how it works, and cannot change it. [How to arrange the folders](docs/GUIDE.md#linking-your-project).

<details>
<summary>Updating to a new version</summary>

<br>

```sh
git pull
```

Close the app and open it again: it gets itself ready. If you come from 0.2.0 or earlier, your folders and tables move to English names on their own, and the originals are kept in `.before-0.3.0/`. If git says there are conflicts, see [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).

</details>

<details>
<summary>Dictating instead of typing (optional)</summary>

<br>

Copy `.env.example` as `.env` and add a [Groq key](https://console.groq.com/keys). What you dictate travels to Groq and to your browser's speech recognition.

</details>

## What you can expect

- **Nothing goes out by itself.** They do not send, publish or pay. What is for your customers waits for your review, and you send it.
- **The AI does not do the math.** Balances, dates and goals come from a program that always gives the same answer.
- **If they do not know, they say so.** Every draft goes through a check: a price that is not yours or a figure without a source is marked before you read it.
- **Your data stays on your computer,** in files you can open, with their own history and out of this repository. What an agent reads does travel to the provider you chose, as when you use it normally.

Before adding customer data, read [SECURITY.md](SECURITY.md): it says what is protected and what is not.

## What it does not do yet

- It does not connect to your email, your calendar or your social networks.
- It is for one person on one computer. It has no users or passwords.
- Codex, OpenCode and Grok were tested on Windows with a simulated model. They still need real use, and Claude is the most tested.
- It has not been tested on macOS. On Windows and Linux, it has.

## Questions

**What does it cost?** The app is free. Each job uses part of the plan you already pay for. With Claude, you see how much at the bottom left.

**Do I need to know how to code?** No. You install the four programs, copy two lines and open a file. From then on, everything is in the app.

**Can I change how an agent works?** Yes. In its profile you add what only applies to your company, and choose the model it uses.

## More

| | |
|---|---|
| [User guide](docs/GUIDE.md) | Every screen, every command and automatic work |
| [If something fails](docs/TROUBLESHOOTING.md) | It does not open, an agent fails, recovering something deleted |
| [How it is built](docs/ARCHITECTURE.md) | The pieces and where everything is |
| [How to help](CONTRIBUTING.md) | Set up your copy, add a command or a language, send a change |
| [Changes](CHANGELOG.md) | What each version brought |

Found a problem or have an idea? [Open an issue](https://github.com/AaronCoorahua/mnm-org/issues/new/choose).

## License

[MIT](LICENSE). Includes skills by [Corey Haines](https://github.com/coreyhaines31/marketingskills), [Anthropic](https://github.com/anthropics/knowledge-work-plugins) and [GreenSock](https://github.com/greensock/gsap-skills), each with [its own license](THIRD-PARTY-SKILLS.md).

MNM Org is an independent project. It is not made or endorsed by Anthropic; Claude is a trademark of Anthropic. It has no relation to OpenAI, OpenCode or xAI either.
