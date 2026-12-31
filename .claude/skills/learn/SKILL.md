---
name: learn
description: Coordination reads what the owner changed, asked to change or discarded, and turns it into short lessons for each agent.
disable-model-invocation: true
---
What the owner corrected and nobody has turned into a lesson yet:
!`python scripts/org.py list corrections`

What the team already knows:
!`python scripts/org.py list memory`

Look only at the corrections with `read: no`. Do not launch agents or search the web.

1. **Look for the habit, not the case.** Compare what they took out with what they put in, and open the file if you need it to understand (`drafts/`, `drafts/sent/` or `drafts/discarded/`). If the owner sent something in `drafts/sent/` after changing it, that is how they write: notice the greeting, the length, the tone and how they close.
2. **Decide whether it teaches something.** It counts if they changed it twice, if they asked for it in plain words, or if the change would help with the next text for someone else. A corrected fact, a name or a date is not a lesson. If in doubt, do not write it down.
3. **Write it down** for whoever needs it: `python scripts/org.py add memory "Greet by name, without the job title." --agent sales --reason "Took the title out of two emails"`. One sentence that says what to do, without customers' names or links, in the language you use with the owner. If it is useful to everyone, `--agent all`.
4. **Tidy up what is there.** If a new lesson improves or contradicts another, change the old one instead of adding: `python scripts/org.py set memory 4 --lesson "…"`. Retire with `--status retired` the one that no longer holds. What the owner removed is not put back.
5. **Mark every correction you looked at,** also the ones that taught nothing: `python scripts/org.py set corrections 7 --read yes`.

If something clashes with `company/voice.md` or with a rule in `CLAUDE.md`, do not write it down: say so in your answer and let the owner decide which one holds.

Answer in under 60 words: what each one learned and what you left aside. If there was nothing to learn, say so in one line.
