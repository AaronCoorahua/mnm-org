<p align="center">
  <img src="docs/imagenes/portada.webp" alt="MNM Org: your company, with a team of agents" width="100%">
</p>

<p align="center"><a href="README.md">Español</a></p>

**MNM Org is an app that runs on your computer and gives your company a team of agents.** They look for customers, write emails and posts, keep the books and plan the week. You read, correct and decide what goes out.

It is made for people who run a company mostly alone and already pay for Claude or ChatGPT. It uses that same plan: no API keys, no extra subscription.

> **The app and the agents speak Spanish only for now.** This page is here so you can decide whether it is useful to you.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagenes/hoy-oscuro.webp">
  <img src="docs/imagenes/hoy-claro.webp" alt="The Today screen, with the team, the drafts to review and the week's pace">
</picture>
</p>

<sub>The company in the screenshots is made up and comes included.</sub>

## Install

You need [Claude Code](https://code.claude.com/docs/en/setup) signed in with a paid plan (Pro or Max), or Codex, OpenCode 1.x or Grok Build with your own account, plus [Node.js 22+](https://nodejs.org), [Python 3.10+](https://www.python.org/downloads/) and [Git](https://git-scm.com).

```sh
git clone https://github.com/AaronCoorahua/mnm-org.git
cd mnm-org
./abrir.sh        # on Windows, double-click abrir.cmd
```

The first run takes a couple of minutes. Then it opens at `http://127.0.0.1:4100`. Choose “Contarlo” to describe your company, or “Mirar con datos inventados” to look around with sample data. If you sell software, link its folder in “Equipo, Proyecto”: the agents read it to learn how it works and cannot change it.

## The team

Coordination splits a goal into dated tasks. Sales finds customers and prepares messages. Growth writes posts and watches competitors. Video makes short clips. Finance keeps the books. Operations answers customers. Product sorts requests.

## What to expect

- **Nothing goes out by itself.** They never send, publish or pay. Everything lands in a tray and you send it.
- **The AI does not do the math.** Balances, dates and goals come from a plain program.
- **Your data stays on your computer,** out of this repository, with its own history. What an agent reads does go to the provider you choose, as in any session of that program.
- **They learn how you like things.** When you correct a draft, it becomes a short lesson they remember. You can see and remove every lesson.
- **Claude is the most tested.** Codex, OpenCode and Grok were tested on Windows against a simulated model; real-world use is still ahead.
- **One person, one computer.** No accounts, no email or calendar connections yet. Tested on Windows and Linux; not yet on macOS.

Read [SECURITY.md](SECURITY.md) before adding customer data (in Spanish).

## License

[MIT](LICENSE). Third-party skills keep [their own licenses](SKILLS-EXTERNOS.md). An independent project, not made or endorsed by Anthropic, OpenAI, OpenCode or xAI.
