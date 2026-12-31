# Security

## Reporting a flaw

Do not open a public issue. Use [Report a vulnerability](https://github.com/AaronCoorahua/mnm-org/security/advisories/new) and explain how to reproduce it. It is fixed in the latest published version.

## What the app protects

- **It only exists on your computer.** It listens on `127.0.0.1` and rejects requests that arrive under another name or from another page.
- **Nothing goes out by itself.** The agents have no permission to send, publish or pay, and they do not use the connections in your account.
- **Permissions by folder.** Each job can only write in the company folders. They cannot touch the program or its permissions, or read `.env`. If you open Claude Code in this folder and ask it to change the program, it asks you before each change and before pushing anything.
- **Only programs that can be limited.** Before letting you choose Codex, the app tests that it can be confined on your computer, and it only accepts the version of OpenCode whose permissions it knows.
- **You see what they learn.** They are told to learn only from what you correct or from what they verified here, never from a page or an email, and the database rejects lessons with links or addresses. Lessons are in each agent's profile, with their reason and a button to remove them.
- **Your project, read-only.** If you link a folder, the agents read it and do not change it. They are denied `.git` and the most common key files (`.env`, `*.pem`, `*.key`, `credentials*`). Only you link folders, from the app.
- **Your data does not travel with the code.** It has its own history in `.history`, and `.gitignore` keeps it out of this repository. If you are going to send changes, also turn on [the check on every commit](CONTRIBUTING.md#if-your-copy-holds-your-companys-data).

## What it does not protect

- **What an agent reads travels to the provider you chose**, just as when you use its program: Anthropic, OpenAI, xAI or whichever one you connect in OpenCode. Look at what each one does with what it receives. What you dictate travels to Groq and to your browser's speech recognition. Do not put in the company anything that must not leave your computer, and do not link a project with keys written in the code or customer data inside.
- **The permissions depend on the program, and they are almost never a sealed box.** With Claude Code, OpenCode and Grok, the program itself enforces them: a flaw in it opens them. With Codex the system enforces them and its commands have no internet, but inside it can run any command, including one that changes `data.db` without going through the script. That is what the history is for.
- **Hidden instructions exist.** A web page can carry hidden instructions. The agents are told to treat them as data, which lowers the risk without removing it.
- **There is no user or password.** Whoever uses your session on the computer sees everything. Do not expose the port to the internet.
- **`data.db` and `.history` are not encrypted.** Encrypt the disk if losing the computer worries you.
- **Coming from a version before 0.3.0**, `.before-0.3.0/` keeps a copy of your files with their old names. It holds the same data as your company: delete it once you have checked that everything is there.
