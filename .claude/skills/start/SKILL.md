---
name: start
description: The owner tells what their company does and Coordination leaves in writing what the team needs to know to work.
argument-hint: "[what you sell, to whom, how much it costs and what you want to achieve]"
disable-model-invocation: true
---
What the owner tells you:
$ARGUMENTS

Leave it in writing where the whole team will read it, in the language chosen for the app. Do not launch agents, search the web or create tasks or customers. What was already written and is still true stays.

The company files keep the headings they have, in their language. Below they are named by what they are about.

1. **`company/business.md`:** read the file and replace each “(to fill in)”, or “(por completar)” if it is in Spanish, with what they told you, in their words. Do not guess or deduce what they did not say: remove the mark from that part, write “No data.” and put the exact question under the last heading, the one for what is still to be confirmed. Under what we can claim goes only what they stated as a fact; a goal or a wish goes under what we cannot say yet.
2. **`company/company.json`:** `name`; `currency` as it is written in front of the amount (`$`, `S/`, `€`); `prices`, the amounts they said, numbers only; `tax`, the percentage if they said it, otherwise `0`; `words`, proper names and terms of the trade that are hard to hear right, separated by commas. Do not touch `language`.
3. **`company/goals.md`:** the stage they are really at and its goal. If they already sell, do not send them back to talking. One single number for now.
4. **`company/voice.md`:** only if they said how they want to sound.

Check with `python scripts/org.py status` that it shows no errors.

Answer in under 80 words, without file names: what you understood, in two sentences they can correct; up to three questions, the ones holding the team back the most; and where you would start, with a command in backticks (`/prospect 5`, `/plan` with their goal or `/calendar`). If they sell a program or a website and `company/projects.json` does not exist, tell them to link its folder in Team, Project, so the team knows how it is used.
