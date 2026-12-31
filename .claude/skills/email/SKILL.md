---
name: email
description: Prepares an email or message for a person or company and leaves it in drafts, ready for you to send.
argument-hint: "[company or person] [what for]"
disable-model-invocation: true
context: fork
agent: sales
---
Prepare this message: $ARGUMENTS

If it names several companies, one draft for each, written only for that company: if the names could be swapped, they are wrong.

1. Read the profile, the company's row and its history (`python scripts/org.py list activity --customer "Name"`): do not ask for what they already answered or repeat what was already said. If there is no profile, research just enough and create it.
2. Decide the type following `company/outreach.md`. If we have never talked to them, it is `cold_email`. Before writing cold, say whether there is a closer way in.
3. Read `company/voice.md`, whatever is in `company/examples/` and the last two of the same type in `drafts/sent/`: that is how they ended up after the owner corrected them. Write the way the owner would talk to that person: greeting by name, why you are writing, what we do in one sentence, an easy ask, closing. Close and warm, without letter formulas. No jargon, regulations or made-up cases in a first email, and no prices.
4. Read it aloud, as if you were the one receiving it on a Monday at nine. Whatever sounds odd, stiff or like a machine, change it. Think of three subjects and leave the one you would open.
5. `to` holds only the email address (or the number, if it is a message), because the app copies it as it is. If you do not have it, write “no data” and say so in your answer. The name goes in `company` and in the greeting.
6. Save it in `drafts/` and run `python scripts/org.py check` on it. Fix what it flags; whatever depends on something only the owner knows, say so.

Hand in the full text, what the check flagged and what to do if they answer yes, no or nothing. Do not mark the company as contacted: that happens when the owner confirms they sent it.
